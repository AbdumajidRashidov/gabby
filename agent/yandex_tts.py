import logging
import os
import re
import time
from typing import Optional, List
import base64

import aiohttp
import numpy as np
from livekit import rtc
from livekit.agents import tts

from dotenv import load_dotenv
load_dotenv(".env.local")
logger = logging.getLogger(__name__)


class PerformanceTimer:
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


class YandexTTS(tts.TTS):
    """
    Yandex SpeechKit TTS v3 implementation for Uzbek language.
    
    Supports both API Key and IAM Token authentication.
    API Documentation: https://cloud.yandex.com/en/docs/speechkit/tts/api/tts-v3-rest
    """

    def __init__(
        self,
        *,
        api_key: str = None,
        iam_token: str = None,
        folder_id: str = None,
        voice: str = "yulduz",  # Uzbek neural voice (yulduz, zamira, nigora)
        language: str = "uz-UZ",  # Uzbek language code
        sample_rate: int = 16000,
        num_channels: int = 1,
        role: str = "neutral",  # neutral, strict, friendly, whisper (depends on voice)
        speed: float = 1,  # Speech speed (0.1 to 3.0)
        max_chunk_length: int = 200,
        enable_streaming: bool = False,
    ) -> None:
        super().__init__(
            capabilities=tts.TTSCapabilities(
                streaming=enable_streaming,
            ),
            sample_rate=sample_rate,
            num_channels=num_channels,
        )

        # Authentication - API Key takes precedence
        self._api_key = api_key or os.getenv("YANDEX_API_KEY")
        self._iam_token = iam_token or os.getenv("YANDEX_IAM_TOKEN")
        self._folder_id = folder_id or os.getenv("YANDEX_FOLDER_ID")

        if not self._api_key and not self._iam_token:
            raise ValueError("Either YANDEX_API_KEY or YANDEX_IAM_TOKEN must be provided")

        if not self._folder_id and not self._api_key:
            raise ValueError("YANDEX_FOLDER_ID is required when using IAM token authentication")

        # TTS endpoint - v3 API
        self._base_url = "https://tts.api.cloud.yandex.net/tts/v3/utteranceSynthesis"

        # Voice configuration
        self._voice = voice
        self._language = language
        self._role = role
        self._speed = speed

        # Audio configuration
        self._sample_rate = sample_rate
        self._num_channels = num_channels
        self._max_chunk_length = max_chunk_length
        self._enable_streaming = enable_streaming

        # HTTP session
        self._session = None
        self._ensure_session()

        logger.info(f"Yandex SpeechKit TTS v3 initialized: voice={self._voice}, lang={self._language}, role={self._role}")

    def _ensure_session(self) -> aiohttp.ClientSession:
        if self._session is None or self._session.closed:
            connector = aiohttp.TCPConnector(
                limit=10,
                limit_per_host=5,
                ssl=True,
                force_close=False,
                enable_cleanup_closed=True,
                ttl_dns_cache=300,
            )
            timeout = aiohttp.ClientTimeout(total=10, connect=3, sock_read=7)

            # Set up authentication headers for v3 API
            headers = {
                'Content-Type': 'application/json',
            }

            if self._api_key:
                headers['Authorization'] = f'Api-Key {self._api_key}'
            elif self._iam_token:
                headers['Authorization'] = f'Bearer {self._iam_token}'
                # Add folder ID to headers when using IAM token
                if self._folder_id:
                    headers['x-folder-id'] = self._folder_id

            self._session = aiohttp.ClientSession(
                connector=connector,
                timeout=timeout,
                headers=headers,
            )
        return self._session

    async def close(self) -> None:
        if self._session and not self._session.closed:
            await self._session.close()
            self._session = None

    def _split_text_into_chunks(self, text: str) -> List[str]:
        """
        Split text into chunks for processing.
        Yandex SpeechKit has a limit of ~5000 characters per request.
        We use smaller chunks for better streaming performance.
        """
        if len(text) <= self._max_chunk_length:
            return [text]

        chunks = []
        sentences = re.split(r'(?<=[.!?])\s+', text)
        current_chunk = ""

        for sentence in sentences:
            if len(sentence) > self._max_chunk_length:
                if current_chunk.strip():
                    chunks.append(current_chunk.strip())
                    current_chunk = ""

                phrases = re.split(r'(?<=[,;])\s+', sentence)
                for phrase in phrases:
                    if len(phrase) > self._max_chunk_length:
                        words = phrase.split()
                        temp_chunk = ""
                        for word in words:
                            if len(temp_chunk + " " + word) <= self._max_chunk_length:
                                temp_chunk += (" " if temp_chunk else "") + word
                            else:
                                if temp_chunk:
                                    chunks.append(temp_chunk.strip())
                                temp_chunk = word
                        if temp_chunk:
                            chunks.append(temp_chunk.strip())
                    else:
                        if len(current_chunk + " " + phrase) <= self._max_chunk_length:
                            current_chunk += (" " if current_chunk else "") + phrase
                        else:
                            if current_chunk.strip():
                                chunks.append(current_chunk.strip())
                            current_chunk = phrase
            else:
                if len(current_chunk + " " + sentence) <= self._max_chunk_length:
                    current_chunk += (" " if current_chunk else "") + sentence
                else:
                    if current_chunk.strip():
                        chunks.append(current_chunk.strip())
                    current_chunk = sentence

        if current_chunk.strip():
            chunks.append(current_chunk.strip())

        chunks = [chunk for chunk in chunks if chunk.strip()]
        logger.debug(f"Split into {len(chunks)} chunks")
        return chunks

    def synthesize(
        self,
        text: str,
        *,
        voice: Optional[str] = None,
        language: Optional[str] = None,
        conn_options: Optional[dict] = None,
    ) -> "YandexTTSStream":
        return YandexTTSStream(
            tts=self,
            text=text,
            voice=voice or self._voice,
            language=language or self._language,
            conn_options=conn_options or {},
        )

    async def _fetch_audio_data(self, text: str, voice: str, language: str) -> bytes:
        """
        Fetch audio data from Yandex SpeechKit API v3.
        
        API Request Format (v3):
        POST https://tts.api.cloud.yandex.net/tts/v3/utteranceSynthesis
        Headers: 
          - Authorization: Api-Key <API_KEY> or Bearer <IAM_TOKEN>
          - x-folder-id: <FOLDER_ID> (for IAM token)
          - Content-Type: application/json
        Body (JSON):
          {
            "text": "text to synthesize",
            "hints": [
              {"voice": "yulduz"},
              {"role": "neutral"},
              {"speed": 1.0}
            ],
            "output_audio_spec": {
              "raw_audio": {
                "audio_encoding": "LINEAR16_PCM",
                "sample_rate_hertz": 16000
              }
            }
          }
        """
        if not text.strip():
            return b""

        try:
            session = self._ensure_session()

            # Prepare v3 request body (JSON format)
            hints = [
                {"voice": voice},
            ]
            
            # Add optional hints
            if self._role:
                hints.append({"role": self._role})
            if self._speed != 1.0:
                hints.append({"speed": self._speed})

            # Configure output audio format - use raw_audio for PCM
            request_body = {
                "text": text.strip(),
                "hints": hints,
                "output_audio_spec": {
                    "raw_audio": {
                        "audio_encoding": "LINEAR16_PCM",
                        "sample_rate_hertz": self._sample_rate
                    }
                }
            }

            request_start = time.perf_counter()

            # Yandex SpeechKit v3 expects JSON body
            async with session.post(
                self._base_url,
                json=request_body,
                ssl=True
            ) as response:
                request_time = (time.perf_counter() - request_start) * 1000
                logger.debug(f"  Yandex TTS network request: {request_time:.2f}ms")

                if response.status != 200:
                    error_text = await response.text()
                    logger.error(f"Yandex TTS API error {response.status}: {error_text}")
                    return b""

                read_start = time.perf_counter()
                
                # v3 API returns JSON with base64-encoded audio chunks
                response_json = await response.json()
                
                # Extract audio data from response
                audio_data = b""
                if "result" in response_json and "audioChunk" in response_json["result"]:
                    audio_chunk = response_json["result"]["audioChunk"]
                    if "data" in audio_chunk:
                        audio_data = base64.b64decode(audio_chunk["data"])
                
                read_time = (time.perf_counter() - read_start) * 1000
                logger.debug(f"  Yandex TTS data read: {read_time:.2f}ms, size: {len(audio_data)} bytes")

                if len(audio_data) == 0:
                    logger.error("Empty audio data received from Yandex TTS")
                    return b""

                return audio_data

        except Exception as e:
            logger.error(f"Error in Yandex TTS API: {e}", exc_info=True)
            return b""

    def _pcm_to_audio_frame(self, pcm_data: bytes) -> rtc.AudioFrame:
        """
        Convert raw PCM data to LiveKit AudioFrame.
        
        Yandex v3 returns LINEAR16_PCM:
        - 16-bit signed integers
        - Little-endian byte order
        - Sample rate as requested (16000 Hz)
        - Mono channel
        """
        audio_array = None

        try:
            if len(pcm_data) == 0:
                return self._create_empty_frame()

            convert_start = time.perf_counter()

            # Parse raw PCM data (16-bit signed, little-endian)
            audio_array = np.frombuffer(pcm_data, dtype=np.int16).copy()

            # Ensure correct sample rate (should already be correct from API)
            samples_per_channel = len(audio_array)

            convert_time = (time.perf_counter() - convert_start) * 1000
            logger.debug(f"  PCM conversion: {convert_time:.2f}ms")

            audio_bytes = audio_array.tobytes()

            # Cleanup before creating frame
            del audio_array
            audio_array = None

            audio_frame = rtc.AudioFrame(
                data=audio_bytes,
                sample_rate=self._sample_rate,
                num_channels=self._num_channels,
                samples_per_channel=samples_per_channel,
            )

            return audio_frame

        except Exception as e:
            logger.error(f"Error converting PCM: {e}")
            return self._create_empty_frame()
        finally:
            if audio_array is not None:
                del audio_array

    def _create_empty_frame(self) -> rtc.AudioFrame:
        empty_samples = int(self._sample_rate * 0.1)
        empty_data = np.zeros(empty_samples, dtype=np.int16)
        empty_bytes = empty_data.tobytes()

        return rtc.AudioFrame(
            data=empty_bytes,
            sample_rate=self._sample_rate,
            num_channels=self._num_channels,
            samples_per_channel=empty_samples,
        )

    def _concatenate_audio_frames(self, frames: List[rtc.AudioFrame]) -> rtc.AudioFrame:
        if not frames:
            return self._create_empty_frame()

        if len(frames) == 1:
            return frames[0]

        try:
            total_samples = sum(
                np.frombuffer(frame.data, dtype=np.int16).shape[0]
                for frame in frames
            )
            combined_audio = np.empty(total_samples, dtype=np.int16)

            offset = 0
            for frame in frames:
                audio_array = np.frombuffer(frame.data, dtype=np.int16)
                length = len(audio_array)
                combined_audio[offset:offset+length] = audio_array
                offset += length

            audio_bytes = combined_audio.tobytes()

            return rtc.AudioFrame(
                data=audio_bytes,
                sample_rate=self._sample_rate,
                num_channels=self._num_channels,
                samples_per_channel=len(combined_audio),
            )

        except Exception as e:
            logger.error(f"Error concatenating frames: {e}")
            return self._create_empty_frame()


class YandexTTSStream:
    def __init__(
        self,
        *,
        tts: YandexTTS,
        text: str,
        voice: str,
        language: str,
        conn_options: dict,
    ) -> None:
        self._tts = tts
        self._text = text
        self._voice = voice
        self._language = language
        self._conn_options = conn_options
        self._chunks = tts._split_text_into_chunks(text)
        self._current_chunk_index = 0
        self._finished = False
        self._overall_start = time.perf_counter()

    def __aiter__(self):
        return self

    async def __aenter__(self):
        return self

    async def __aexit__(self, exc_type, exc_val, exc_tb):
        return None

    async def __anext__(self) -> tts.SynthesizedAudio:
        if self._finished or self._current_chunk_index >= len(self._chunks):
            raise StopAsyncIteration

        try:
            current_chunk = self._chunks[self._current_chunk_index]
            chunk_id = f"chunk_{self._current_chunk_index}"

            chunk_start = time.perf_counter()

            logger.info(f"⏱️ [Yandex TTS: Chunk {self._current_chunk_index + 1}/{len(self._chunks)}] '{current_chunk[:30]}...'")

            with PerformanceTimer("Yandex TTS: Fetch audio"):
                pcm_data = await self._tts._fetch_audio_data(current_chunk, self._voice, self._language)

            with PerformanceTimer("Yandex TTS: Convert to frame"):
                audio_frame = self._tts._pcm_to_audio_frame(pcm_data)

            chunk_time = (time.perf_counter() - chunk_start) * 1000
            logger.info(f"⏱️ [Yandex TTS: Chunk {self._current_chunk_index + 1} TOTAL] took {chunk_time:.2f}ms")

            synthesized_audio = tts.SynthesizedAudio(
                frame=audio_frame,
                request_id=f"yandex_tts_{hash(self._text)}",
                segment_id=chunk_id,
            )

            self._current_chunk_index += 1

            if self._current_chunk_index >= len(self._chunks):
                self._finished = True
                total_time = (time.perf_counter() - self._overall_start) * 1000
                logger.info(f"⏱️ [Yandex TTS: ALL CHUNKS TOTAL] took {total_time:.2f}ms")

            return synthesized_audio

        except Exception as e:
            logger.error(f"Error in Yandex TTS chunk {self._current_chunk_index}: {e}")

            self._current_chunk_index += 1

            empty_frame = self._tts._create_empty_frame()
            return tts.SynthesizedAudio(
                frame=empty_frame,
                request_id=f"yandex_tts_error_{hash(self._text)}",
                segment_id=f"chunk_{self._current_chunk_index - 1}_error",
            )

    async def collect_all(self) -> tts.SynthesizedAudio:
        try:
            frames = []
            async for synthesized_audio in self:
                frames.append(synthesized_audio.frame)

            combined_frame = self._tts._concatenate_audio_frames(frames)

            return tts.SynthesizedAudio(
                frame=combined_frame,
                request_id=f"yandex_tts_complete_{hash(self._text)}",
                segment_id="complete",
            )

        except Exception as e:
            logger.error(f"Error collecting Yandex TTS chunks: {e}")
            empty_frame = self._tts._create_empty_frame()
            return tts.SynthesizedAudio(
                frame=empty_frame,
                request_id=f"yandex_tts_error_{hash(self._text)}",
                segment_id="complete_error",
            )


def create_yandex_tts(
    api_key: str = None,
    iam_token: str = None,
    folder_id: str = None,
    voice: str = None,
    language: str = "uz-UZ",
    role: str = "friendly",
    speed: float = 1.4,
    enable_streaming: bool = False,
    max_chunk_length: int = 200,
) -> YandexTTS:
    """
    Create a Yandex SpeechKit TTS v3 instance.
    
    Args:
        api_key: Yandex Cloud API key (alternative to IAM token)
        iam_token: Yandex Cloud IAM token (alternative to API key)
        folder_id: Yandex Cloud folder ID (required for IAM auth)
        voice: Voice name (yulduz, zamira, nigora for Uzbek)
        language: Language code (default: "uz-UZ")
        role: Voice role - neutral, strict, friendly, whisper (depends on voice)
        speed: Speech speed (0.1 to 3.0, default: 1.2)
        enable_streaming: Enable streaming mode
        max_chunk_length: Maximum text chunk length for processing
    
    Returns:
        YandexTTS instance
    """
    return YandexTTS(
        api_key=api_key or os.getenv("YANDEX_API_KEY"),
        iam_token=iam_token or os.getenv("YANDEX_IAM_TOKEN"),
        folder_id=folder_id or os.getenv("YANDEX_FOLDER_ID"),
        voice=voice or os.getenv("YANDEX_VOICE_ID", "yulduz"),
        language=language,
        role=role,
        speed=speed,
        enable_streaming=enable_streaming,
        max_chunk_length=max_chunk_length,
    )
