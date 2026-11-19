import os
from pathlib import Path

# Base directories
BASE_DIR = Path(__file__).resolve().parent
WORKSPACE_DIR = BASE_DIR.parent.parent
PROMPTS_DIR = BASE_DIR / "prompts"
CACHE_DIR = Path(os.environ.get("VIDEOAI_CACHE_DIR", str(Path.home() / ".cache" / "videoai")))
CACHE_DIR.mkdir(parents=True, exist_ok=True)

# Server Config
HOST = os.environ.get("VIDEOAI_SIDECAR_HOST", "127.0.0.1")
PORT = int(os.environ.get("VIDEOAI_SIDECAR_PORT", "8765"))

# API Keys
SARVAM_API_KEY = os.environ.get("SARVAM_API_KEY", "")
BULIAI_API_KEY = os.environ.get("BULIAI_API_KEY", "")
ELEVENLABS_API_KEY = os.environ.get("ELEVENLABS_API_KEY", "")

# Default Reference Prompts for IndicF5
DEFAULT_INDICF5_REF_AUDIO = str(PROMPTS_DIR / "PAN_F_HAPPY_00001.wav")
DEFAULT_INDICF5_REF_TEXT = "ਭਹੰਪੀ ਵਿੱਚ ਸਮਾਰਕਾਂ ਦੇ ਭਵਨ ਨਿਰਮਾਣ ਕਲਾ ਦੇ ਵੇਰਵੇ ਗੁੰਝਲਦਾਰ ਅਤੇ ਹੈਰਾਨ ਕਰਨ ਵਾਲੇ ਹਨ, ਜੋ ਮੈਨੂੰ ਖੁਸ਼ ਕਰਦੇ ਹਨ।"

# Voice Catalog
VOICE_CATALOG = {
    "edge_tts": [
        # Hindi
        {"id": "hi-IN-SwaraNeural", "name": "Swara", "lang": "hi", "gender": "female", "badge": "Popular"},
        {"id": "hi-IN-MadhurNeural", "name": "Madhur", "lang": "hi", "gender": "male", "badge": "Expressive"},
        # Bengali
        {"id": "bn-BD-NabanitaNeural", "name": "Nabanita (BD)", "lang": "bn", "gender": "female", "badge": "Natural"},
        {"id": "bn-BD-PradeepNeural", "name": "Pradeep (BD)", "lang": "bn", "gender": "male", "badge": "Deep"},
        {"id": "bn-IN-TanishaaNeural", "name": "Tanishaa (IN)", "lang": "bn", "gender": "female", "badge": "Melodic"},
        {"id": "bn-IN-BashkarNeural", "name": "Bashkar (IN)", "lang": "bn", "gender": "male", "badge": "Crisp"},
        # English
        {"id": "en-US-GuyNeural", "name": "Guy (US)", "lang": "en", "gender": "male", "badge": "Studio Tech"},
        {"id": "en-US-JennyNeural", "name": "Jenny (US)", "lang": "en", "gender": "female", "badge": "Clear"},
        {"id": "en-IN-NeerjaNeural", "name": "Neerja (IN)", "lang": "en", "gender": "female", "badge": "Indic En"},
        {"id": "en-IN-PrabhatNeural", "name": "Prabhat (IN)", "lang": "en", "gender": "male", "badge": "Indic En"},
    ],
    "indicf5": [
        {"id": "indicf5-pan-f", "name": "IndicF5 Sister (Zero-Shot)", "lang": "hi", "gender": "female", "badge": "Local AI"},
        {"id": "indicf5-mar-f", "name": "IndicF5 Marathi Voice", "lang": "mr", "gender": "female", "badge": "Local AI"},
        {"id": "indicf5-kan-f", "name": "IndicF5 Kannada Voice", "lang": "kn", "gender": "female", "badge": "Local AI"},
    ],
    "sarvam": [
        {"id": "sarvam-bulbul-v4", "name": "Sarvam Bulbul v4", "lang": "hi", "gender": "female", "badge": "Ultra Low Latency"},
    ],
    "buliai": [
        {"id": "buli-bangla-v2", "name": "BuliAI Native Bangla", "lang": "bn", "gender": "female", "badge": "Dhaka Native"},
    ],
    "elevenlabs": [
        {"id": "eleven-multilingual-v2", "name": "Eleven Multilingual", "lang": "en", "gender": "neutral", "badge": "High Fidelity"},
    ]
}
