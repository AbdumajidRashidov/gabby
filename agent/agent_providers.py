"""
Agent Provider Factories for Multi-Language Support

This module provides factory functions to create appropriate STT and TTS providers
based on the configured language.

Supported languages:
- English (en, en-US, en-GB): Deepgram STT + Cartesia TTS
- Uzbek (uz, uz-UZ): Yandex SpeechKit STT + TTS
"""

import structlog
from livekit.plugins import deepgram, cartesia, silero
from config import config
from yandex_stt import YandexSTT
from yandex_tts import YandexTTS

logger = structlog.get_logger()


def create_stt_provider(language: str):
    """
    Create Speech-to-Text provider based on language.

    Args:
        language: Language code (e.g., "en", "en-GB", "uz", "uz-UZ")

    Returns:
        STT provider instance (Deepgram for English, Yandex for Uzbek)
    """
    # Normalize language code
    lang_code = language.lower().split("-")[0] if language else "en"

    if lang_code == "uz":
        # Uzbek - Use Yandex SpeechKit
        logger.info("initializing_yandex_stt", language=language)

        return YandexSTT(
            api_key=config.yandex_api_key,
            language=language if "uz" in language.lower() else "uz-UZ",
            model="general",
            profanity_filter=False,
            partial_results=False,
        )
    else:
        # English (default) - Use Deepgram
        logger.info("initializing_deepgram_stt", language=language)

        # Use the full language code if provided, otherwise default
        deepgram_lang = language if language else config.deepgram_language

        return deepgram.STT(
            api_key=config.deepgram_api_key,
            model=config.deepgram_model,
            language=deepgram_lang,
        )


def create_tts_provider(language: str, voice_id: str = None):
    """
    Create Text-to-Speech provider based on language.

    Args:
        language: Language code (e.g., "en", "en-GB", "uz", "uz-UZ")
        voice_id: Optional voice ID override

    Returns:
        TTS provider instance (Cartesia for English, Yandex for Uzbek)
    """
    # Normalize language code
    lang_code = language.lower().split("-")[0] if language else "en"

    if lang_code == "uz":
        # Uzbek - Use Yandex SpeechKit
        logger.info("initializing_yandex_tts", language=language, voice=voice_id)

        # Uzbek voices: yulduz (default), zamira, nigora
        uzbek_voice = voice_id or config.yandex_voice_id

        return YandexTTS(
            api_key=config.yandex_api_key,
            voice=uzbek_voice,
            language=language if "uz" in language.lower() else "uz-UZ",
            role="neutral",
            speed=1.0,
            enable_streaming=False,
            max_chunk_length=200,
        )
    else:
        # English (default) - Use Cartesia
        logger.info("initializing_cartesia_tts", language=language, voice=voice_id)

        # Use provided voice_id or default from config
        english_voice = voice_id or config.cartesia_voice_id

        # Use the full language code if provided, otherwise default to "en"
        cartesia_lang = language if language else "en"

        return cartesia.TTS(
            api_key=config.cartesia_api_key,
            voice=english_voice,
            language=cartesia_lang,
        )


def create_vad_provider():
    """
    Create Voice Activity Detection provider.

    Returns:
        VAD provider instance (Silero - language-agnostic)
    """
    logger.info("initializing_silero_vad")
    return silero.VAD.load()


def get_language_name(language_code: str) -> str:
    """
    Get human-readable language name from language code.

    Args:
        language_code: Language code (e.g., "en", "uz", "en-GB")

    Returns:
        Human-readable language name
    """
    lang_map = {
        "en": "English",
        "en-us": "English (US)",
        "en-gb": "English (UK)",
        "uz": "Uzbek",
        "uz-uz": "Uzbek",
    }

    normalized = language_code.lower() if language_code else "en"
    return lang_map.get(normalized, "English")
