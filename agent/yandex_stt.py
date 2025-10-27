import asyncio
import logging
import os
import time
import wave
import io
from typing import Optional, Union

import aiohttp
import numpy as np
from livekit import rtc
from livekit.agents import stt, metrics

from dotenv import load_dotenv
load_dotenv(".env.local")
logger = logging.getLogger(__name__)


class PerformanceTimer:
    """Context manager for timing code blocks"""
    def __init__(self, name: str, logger_instance=None):
        self.name = name
        self.logger = logger_instance or logger
        self.start_time = None

    def __enter__(self):
        self.start_time = time.perf_counter()
        return self

    def __exit__(self, *args):
        elapsed = (time.perf_counter() - self.start_time) * 1000
        self.logger.info(f"⏱️ [{self.name}] took {elapsed:.2f}ms")


class YandexSTT(stt.STT):
    """
    Yandex SpeechKit STT v3 implementation for Uzbek language.

    Supports both API Key and IAM Token authentication.
    API Documentation: https://cloud.yandex.com/en/docs/speechkit/stt/api/
    """

    def __init__(
        self,
        *,
        api_key: str = None,
        iam_token: str = None,
        folder_id: str = None,
        language: str = "uz-UZ",  # Uzbek language code
        sample_rate: int = 16000,
        model: str = "general",  # general, general:rc, or custom model
        profanity_filter: bool = False,
        partial_results: bool = False,
    ) -> None:
        super().__init__(
            capabilities=stt.STTCapabilities(
                streaming=False,
                interim_results=partial_results,
            )
        )

        # Authentication - API Key takes precedence
        self._api_key = api_key or os.getenv("YANDEX_API_KEY")
        self._iam_token = iam_token or os.getenv("YANDEX_IAM_TOKEN")
        self._folder_id = folder_id or os.getenv("YANDEX_FOLDER_ID")

        if not self._api_key and not self._iam_token:
            raise ValueError("Either YANDEX_API_KEY or YANDEX_IAM_TOKEN must be provided")

        if not self._folder_id and not self._api_key:
            raise ValueError("YANDEX_FOLDER_ID is required when using IAM token authentication")

        # STT endpoint - v3 API
        self._base_url = "https://stt.api.cloud.yandex.net/speech/v1/stt:recognize"

        # Recognition configuration
        self._language = language
        self._sample_rate = sample_rate
        self._model = model
        self._profanity_filter = profanity_filter
        self._partial_results = partial_results

        # Reusable buffer for audio file generation
        self._wav_buffer = io.BytesIO()

        # Pre-create session on initialization
        self._session = None
        self._ensure_session()

        logger.info(f"Yandex SpeechKit STT initialized: lang={self._language}, model={self._model}")

    def _ensure_session(self) -> aiohttp.ClientSession:
        if self._session is None or self._session.closed:
            # Optimized connector settings for better performance
            connector = aiohttp.TCPConnector(
                limit=20,
                limit_per_host=10,
                ttl_dns_cache=300,
                ssl=True,
                force_close=False,
                enable_cleanup_closed=True,
                keepalive_timeout=30,
            )

            # Timeout settings
            timeout = aiohttp.ClientTimeout(
                total=10,      # Total timeout
                connect=2,     # Connection timeout
                sock_read=8    # Read timeout
            )

            # Set up authentication headers
            headers = {
                'Accept': 'application/json',
            }

            if self._api_key:
                headers['Authorization'] = f'Api-Key {self._api_key}'
            elif self._iam_token:
                headers['Authorization'] = f'Bearer {self._iam_token}'

            self._session = aiohttp.ClientSession(
                connector=connector,
                timeout=timeout,
                headers=headers,
            )
            logger.info(f"Yandex STT session initialized: {self._base_url}")
        return self._session

    async def close(self) -> None:
        if self._session and not self._session.closed:
            await self._session.close()
            self._session = None

    async def _recognize_impl(
        self,
        buffer: Union[rtc.AudioFrame, bytes],
        *,
        language: Optional[str] = None,
        conn_options: Optional[dict] = None,
    ) -> stt.SpeechEvent:
        overall_start = time.perf_counter()

        try:
            # Quick validation
            if isinstance(buffer, rtc.AudioFrame):
                audio_duration = buffer.samples_per_channel / buffer.sample_rate
                if audio_duration < 0.1:  # Skip very short audio (< 100ms)
                    logger.debug(f"Skipping short audio: {audio_duration:.2f}s")
                    return self._empty_result(language or self._language)

            prep_start = time.perf_counter()
            audio_data = self._prepare_audio_file(buffer)
            prep_time = (time.perf_counter() - prep_start) * 1000
            logger.debug(f"  📦 Audio prep: {prep_time:.2f}ms")

            if len(audio_data) == 0:
                return self._empty_result(language or self._language)

            if isinstance(buffer, rtc.AudioFrame):
                audio_duration = buffer.samples_per_channel / buffer.sample_rate
            else:
                audio_duration = len(audio_data) / (self._sample_rate * 2)

            network_start = time.perf_counter()
            transcript = await self._transcribe_audio(audio_data, language)
            network_time = (time.perf_counter() - network_start) * 1000
            logger.info(f"  🌐 Yandex STT API call: {network_time:.2f}ms")

            processing_time = time.perf_counter() - overall_start
            total_ms = processing_time * 1000
            logger.info(f"⏱️ [Yandex STT: TOTAL] took {total_ms:.2f}ms")

            try:
                metrics.STTMetrics(
                    audio_duration=audio_duration,
                    duration=processing_time,
                    streamed=False,
                )
            except Exception:
                pass

            if transcript and transcript.strip():
                logger.info(f"✅ Yandex STT [{audio_duration:.2f}s audio → {total_ms:.0f}ms]: '{transcript[:50]}...'")

                # Warn if RTF (Real-Time Factor) is too high
                rtf = processing_time / audio_duration if audio_duration > 0 else 0
                if rtf > 2.0:
                    logger.warning(f"⚠️ High STT RTF: {rtf:.2f}x (should be <2x)")

                return stt.SpeechEvent(
                    type=stt.SpeechEventType.FINAL_TRANSCRIPT,
                    alternatives=[
                        stt.SpeechData(
                            text=transcript.strip(),
                            confidence=1.0,
                            language=language or self._language,
                        )
                    ],
                )
            else:
                logger.warning(f"⚠️ Yandex STT empty result after {total_ms:.0f}ms")
                return self._empty_result(language or self._language)

        except Exception as e:
            logger.error(f"❌ Error in Yandex STT: {e}")
            return self._empty_result(language or self._language)

    async def _transcribe_audio(self, audio_data: bytes, language: Optional[str] = None) -> str:
        """
        Transcribe audio using Yandex SpeechKit API v3.

        API Request Format:
        POST https://stt.api.cloud.yandex.net/speech/v1/stt:recognize
        Headers:
          - Authorization: Api-Key <API_KEY> or Bearer <IAM_TOKEN>
          - x-folder-id: <FOLDER_ID> (for IAM token)
        Query Parameters:
          - lang: uz-UZ (language code)
          - model: general (recognition model)
          - sampleRateHertz: 16000 (sample rate)
          - profanityFilter: false (filter profanity)
          - format: lpcm (audio format: lpcm or oggopus)
        Body:
          Raw audio data (LPCM 16-bit PCM)
        """
        session = self._ensure_session()
        lang = language or self._language

        try:
            # Build query parameters
            params = {
                'lang': lang,
                'model': self._model,
                'sampleRateHertz': self._sample_rate,
                'profanityFilter': 'true' if self._profanity_filter else 'false',
                'format': 'lpcm',  # Linear PCM format
            }

            # Add folder_id for IAM token auth (can be in header or query param)
            if self._folder_id and not self._api_key:
                params['folderId'] = self._folder_id

            # Extract PCM data from WAV file
            pcm_data = self._extract_pcm_from_wav(audio_data)

            # Send request with PCM audio in body
            async with session.post(
                self._base_url,
                params=params,
                data=pcm_data,
                headers={'Content-Type': 'audio/x-pcm;bit=16;rate=16000'},
                ssl=True,
            ) as response:
                if response.status != 200:
                    error_text = await response.text()
                    logger.error(f"Yandex STT API error {response.status}: {error_text[:200]}")
                    return ""

                # Parse response
                response_data = await response.json()

                # Extract transcript from response
                # Response format: {"result": "transcribed text"}
                if "result" in response_data:
                    return response_data["result"].strip()

                return ""

        except asyncio.TimeoutError:
            logger.error(f"Yandex STT timeout - service may be overloaded")
            return ""
        except aiohttp.ClientError as e:
            logger.error(f"Yandex STT network error: {e}")
            return ""
        except Exception as e:
            logger.error(f"Error transcribing with Yandex STT: {e}", exc_info=True)
            return ""

    def _prepare_audio_file(self, buffer: Union[rtc.AudioFrame, bytes]) -> bytes:
        """Prepare audio data as WAV format for processing"""
        try:
            if isinstance(buffer, rtc.AudioFrame):
                # Convert to numpy array
                audio_data = np.frombuffer(buffer.data, dtype=np.int16)

                # Channel conversion (if needed)
                if buffer.num_channels > 1:
                    audio_data = audio_data.reshape(-1, buffer.num_channels)
                    # Use mean for mono conversion (simple and fast)
                    audio_data = audio_data.mean(axis=1).astype(np.int16)

                # Resampling (if needed) - use simple linear interpolation
                if buffer.sample_rate != self._sample_rate:
                    ratio = self._sample_rate / buffer.sample_rate
                    new_length = int(len(audio_data) * ratio)
                    if new_length > 0 and ratio != 1.0:
                        indices = np.linspace(0, len(audio_data) - 1, new_length)
                        audio_data = np.interp(indices, np.arange(len(audio_data)), audio_data).astype(np.int16)

                # Create WAV file in memory (reuse buffer)
                self._wav_buffer.seek(0)
                self._wav_buffer.truncate()

                with wave.open(self._wav_buffer, 'wb') as wav_file:
                    wav_file.setnchannels(1)
                    wav_file.setsampwidth(2)
                    wav_file.setframerate(self._sample_rate)
                    wav_file.writeframes(audio_data.tobytes())

                return self._wav_buffer.getvalue()

            # If already bytes, return as-is
            return buffer if isinstance(buffer, bytes) else b""

        except Exception as e:
            logger.error(f"Error preparing audio: {e}", exc_info=True)
            return b""

    def _extract_pcm_from_wav(self, wav_data: bytes) -> bytes:
        """Extract raw PCM data from WAV file"""
        try:
            with wave.open(io.BytesIO(wav_data), 'rb') as wav_file:
                # Read all audio frames (this is the raw PCM data)
                pcm_data = wav_file.readframes(wav_file.getnframes())
                return pcm_data
        except Exception as e:
            logger.error(f"Error extracting PCM from WAV: {e}")
            return b""

    def _empty_result(self, language: str) -> stt.SpeechEvent:
        return stt.SpeechEvent(
            type=stt.SpeechEventType.FINAL_TRANSCRIPT,
            alternatives=[stt.SpeechData(text="", confidence=0.0, language=language)],
        )


def create_yandex_stt(
    api_key: str = None,
    iam_token: str = None,
    folder_id: str = None,
    language: str = "uz-UZ",
    model: str = "general",
    profanity_filter: bool = False,
    partial_results: bool = False,
) -> YandexSTT:
    """
    Create a Yandex SpeechKit STT instance.

    Args:
        api_key: Yandex Cloud API key (alternative to IAM token)
        iam_token: Yandex Cloud IAM token (alternative to API key)
        folder_id: Yandex Cloud folder ID (required for IAM auth)
        language: Language code (default: "uz-UZ" for Uzbek)
        model: Recognition model (default: "general")
        profanity_filter: Filter profanity in transcripts
        partial_results: Enable partial/interim results

    Returns:
        YandexSTT instance
    """
    return YandexSTT(
        api_key=api_key or os.getenv("YANDEX_API_KEY"),
        iam_token=iam_token or os.getenv("YANDEX_IAM_TOKEN"),
        folder_id=folder_id or os.getenv("YANDEX_FOLDER_ID"),
        language=language,
        model=model,
        profanity_filter=profanity_filter,
        partial_results=partial_results,
    )
