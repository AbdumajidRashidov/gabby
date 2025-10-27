import os
from dataclasses import dataclass
from dotenv import load_dotenv

load_dotenv()

@dataclass
class Config:
    # LiveKit
    livekit_url: str = os.getenv("LIVEKIT_URL", "")
    livekit_api_key: str = os.getenv("LIVEKIT_API_KEY", "")
    livekit_api_secret: str = os.getenv("LIVEKIT_API_SECRET", "")

    # Gemini
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    gemini_model: str = "gemini-2.0-flash"

    # Deepgram
    deepgram_api_key: str = os.getenv("DEEPGRAM_API_KEY", "")
    deepgram_model: str = "nova-2-phonecall"
    deepgram_language: str = "en"

    # Cartesia
    cartesia_api_key: str = os.getenv("CARTESIA_API_KEY", "")
    cartesia_voice_id: str = "71a7ad14-091c-4e8e-a314-022ece01c121"  # British female Charlotte - Heiress

    # Yandex SpeechKit (for Uzbek)
    yandex_api_key: str = os.getenv("YANDEX_API_KEY", "")
    yandex_iam_token: str = os.getenv("YANDEX_IAM_TOKEN", "")
    yandex_folder_id: str = os.getenv("YANDEX_FOLDER_ID", "")
    yandex_voice_id: str = os.getenv("YANDEX_VOICE_ID", "yulduz")  # Uzbek female voice: yulduz, zamira, nigora

    # Backend
    backend_url: str = os.getenv("BACKEND_URL") or ""
    backend_api_key: str = os.getenv("BACKEND_API_KEY") or ""

    # Redis
    redis_url: str = os.getenv("REDIS_URL") or ""

    def __post_init__(self):
        """Validate required configuration"""
        if not self.backend_url:
            raise ValueError("BACKEND_URL environment variable is required")
        if not self.backend_api_key:
            raise ValueError("BACKEND_API_KEY environment variable is required")
        if not self.redis_url:
            raise ValueError("REDIS_URL environment variable is required")

    # Logging
    log_level: str = os.getenv("LOG_LEVEL", "INFO")

config = Config()
