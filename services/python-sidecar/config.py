import os
from pathlib import Path

# Base directories
BASE_DIR = Path(__file__).resolve().parent
WORKSPACE_DIR = BASE_DIR.parent.parent
PROMPTS_DIR = BASE_DIR / "prompts"
CACHE_DIR = Path(os.environ.get("VIDEOAI_CACHE_DIR", str(Path.home() / ".cache" / "videoai")))
CACHE_DIR.mkdir(parents=True, exist_ok=True)

# Automatically read root .env file if available
ROOT_ENV = WORKSPACE_DIR / ".env"
if ROOT_ENV.exists():
    for line in ROOT_ENV.read_text().splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            os.environ.setdefault(k.strip(), v.strip())

# Server Config
HOST = os.environ.get("VIDEOAI_SIDECAR_HOST", "127.0.0.1")
PORT = int(os.environ.get("VIDEOAI_SIDECAR_PORT", "8765"))

def get_sarvam_api_key():
    # Dynamic reload from workspace .env so key updates take effect immediately without restart
    if ROOT_ENV.exists():
        for line in ROOT_ENV.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                if k.strip() == "SARVAM_API_KEY":
                    val = v.strip()
                    if val and val != "CONFIGURED" and "..." not in val:
                        os.environ["SARVAM_API_KEY"] = val
                        return val
    return os.environ.get("SARVAM_API_KEY", "")

def get_deepgram_api_key():
    if ROOT_ENV.exists():
        for line in ROOT_ENV.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                if k.strip() == "DEEPGRAM_API_KEY" and v.strip() and "..." not in v.strip():
                    os.environ["DEEPGRAM_API_KEY"] = v.strip()
                    return v.strip()
    return os.environ.get("DEEPGRAM_API_KEY", "")

# API Keys
SARVAM_API_KEY = get_sarvam_api_key()
BULIAI_API_KEY = os.environ.get("BULIAI_API_KEY", "")
ELEVENLABS_API_KEY = os.environ.get("ELEVENLABS_API_KEY", "")

# Default Reference Prompts for IndicF5
DEFAULT_INDICF5_REF_AUDIO = str(PROMPTS_DIR / "PAN_F_HAPPY_00001.wav")
DEFAULT_INDICF5_REF_TEXT = "ਭਹੰਪੀ ਵਿੱਚ ਸਮਾਰਕਾਂ ਦੇ ਭਵਨ ਨਿਰਮਾਣ ਕਲਾ ਦੇ ਵੇਰਵੇ ਗੁੰਝਲਦਾਰ ਅਤੇ ਹੈਰਾਨ ਕਰਨ ਵਾਲੇ ਹਨ, ਜੋ ਮੈਨੂੰ ਖੁਸ਼ ਕਰਦੇ ਹਨ।"

# Voice Catalog with Bulbul v3 speakers
VOICE_CATALOG = {
    "sarvam": [
        # Hindi
        {"id": "ritu", "name": "Ritu (Viral Reels)", "lang": "hi", "gender": "female", "badge": "Expressive", "speaker": "ritu", "lang_code": "hi-IN"},
        {"id": "sunny", "name": "Sunny (Reels Creator)", "lang": "hi", "gender": "male", "badge": "High Energy", "speaker": "sunny", "lang_code": "hi-IN"},
        {"id": "anand", "name": "Anand (News Authority)", "lang": "hi", "gender": "male", "badge": "Authority", "speaker": "anand", "lang_code": "hi-IN"},
        {"id": "kavya", "name": "Kavya (Conversational)", "lang": "hi", "gender": "female", "badge": "Natural", "speaker": "kavya", "lang_code": "hi-IN"},
        {"id": "shubh", "name": "Shubh (Storytelling)", "lang": "hi", "gender": "male", "badge": "Narrative", "speaker": "shubh", "lang_code": "hi-IN"},
        {"id": "priya", "name": "Priya (Warm Voice)", "lang": "hi", "gender": "female", "badge": "Friendly", "speaker": "priya", "lang_code": "hi-IN"},
        {"id": "aditya", "name": "Aditya (Commercial)", "lang": "hi", "gender": "male", "badge": "Promo", "speaker": "aditya", "lang_code": "hi-IN"},
        
        # Bengali
        {"id": "roopa", "name": "Roopa (Kolkata Natural)", "lang": "bn", "gender": "female", "badge": "Melodic", "speaker": "roopa", "lang_code": "bn-IN"},
        {"id": "ratan", "name": "Ratan (Bengali Deep)", "lang": "bn", "gender": "male", "badge": "Podcast", "speaker": "ratan", "lang_code": "bn-IN"},
        {"id": "ishita", "name": "Ishita (Bengali Clear)", "lang": "bn", "gender": "female", "badge": "Clear", "speaker": "ishita", "lang_code": "bn-IN"},

        # English (Indic Accent)
        {"id": "shubh", "name": "Shubh (Studio Narration)", "lang": "en", "gender": "male", "badge": "Tech Explainer", "speaker": "shubh", "lang_code": "en-IN"},
        {"id": "simran", "name": "Simran (Global English)", "lang": "en", "gender": "female", "badge": "Professional", "speaker": "simran", "lang_code": "en-IN"},
        {"id": "varun", "name": "Varun (Dynamic English)", "lang": "en", "gender": "male", "badge": "Energetic", "speaker": "varun", "lang_code": "en-IN"},

        # Tamil
        {"id": "gokul", "name": "Gokul (Tamil)", "lang": "ta", "gender": "male", "badge": "Tamil", "speaker": "gokul", "lang_code": "ta-IN"},
        {"id": "vijay", "name": "Vijay (Tamil)", "lang": "ta", "gender": "male", "badge": "Tamil", "speaker": "vijay", "lang_code": "ta-IN"},

        # Telugu
        {"id": "kavitha", "name": "Kavitha (Telugu)", "lang": "te", "gender": "female", "badge": "Telugu", "speaker": "kavitha", "lang_code": "te-IN"},
        {"id": "tarun", "name": "Tarun (Telugu)", "lang": "te", "gender": "male", "badge": "Telugu", "speaker": "tarun", "lang_code": "te-IN"},

        # Kannada
        {"id": "dev", "name": "Dev (Kannada)", "lang": "kn", "gender": "male", "badge": "Kannada", "speaker": "dev", "lang_code": "kn-IN"},

        # Marathi
        {"id": "soham", "name": "Soham (Marathi)", "lang": "mr", "gender": "male", "badge": "Marathi", "speaker": "soham", "lang_code": "mr-IN"},
        {"id": "rupali", "name": "Rupali (Marathi)", "lang": "mr", "gender": "female", "badge": "Marathi", "speaker": "rupali", "lang_code": "mr-IN"},

        # Gujarati
        {"id": "pooja", "name": "Pooja (Gujarati)", "lang": "gu", "gender": "female", "badge": "Gujarati", "speaker": "pooja", "lang_code": "gu-IN"},

        # Punjabi
        {"id": "rahul", "name": "Rahul (Punjabi)", "lang": "pa", "gender": "male", "badge": "Punjabi", "speaker": "rahul", "lang_code": "pa-IN"},
    ],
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
    "buliai": [
        {"id": "buli-bangla-v2", "name": "BuliAI Native Bangla", "lang": "bn", "gender": "female", "badge": "Dhaka Native"},
    ],
    "elevenlabs": [
        {"id": "eleven-multilingual-v2", "name": "Eleven Multilingual", "lang": "en", "gender": "neutral", "badge": "High Fidelity"},
    ]
}
