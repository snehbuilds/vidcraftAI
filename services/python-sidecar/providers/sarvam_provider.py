import os
import base64
import subprocess
from pathlib import Path
from typing import Optional, Dict, Any

def get_language_code(lang_str: str) -> str:
    """Map common language abbreviations to Sarvam language codes."""
    mapping = {
        "hi": "hi-IN",
        "bn": "bn-IN",
        "en": "en-IN",
        "ta": "ta-IN",
        "te": "te-IN",
        "kn": "kn-IN",
        "mr": "mr-IN",
        "gu": "gu-IN",
        "pa": "pa-IN",
        "ml": "ml-IN",
        "od": "od-IN",
    }
    return mapping.get(lang_str.lower(), "hi-IN" if "hi" in lang_str else lang_str)


async def synthesize_sarvam(
    text: str,
    output_path: str,
    api_key: Optional[str] = None,
    language_code: Optional[str] = None,
    speaker: Optional[str] = None,
    pace: float = 1.0,
    pitch: float = 0.0,
    model: str = "bulbul:v3"
) -> Dict[str, Any]:
    """
    Synthesize speech via Sarvam AI's Bulbul v3 Text-to-Speech API.
    Supports 11+ Indian languages with low latency and expressive prosody.
    """
    try:
        from config import get_sarvam_api_key
    except ImportError:
        from ..config import get_sarvam_api_key
    token = api_key or get_sarvam_api_key()

    if not token:
        # Fall back gracefully to Edge-TTS if no API key is provided
        from .edge_tts_provider import synthesize_edge_tts
        print("[Sarvam] No API key found, falling back to Edge TTS")
        return await synthesize_edge_tts(text=text, voice="hi-IN-SwaraNeural", output_path=output_path)

    VALID_SPEAKERS = {
        "bn-IN": ["roopa", "ratan", "ishita"],
        "hi-IN": ["ritu", "sunny", "anand", "kavya", "shubh", "priya", "aditya"],
        "en-IN": ["shubh", "simran", "varun"],
        "ta-IN": ["gokul", "vijay"],
        "te-IN": ["kavitha", "tarun"],
        "kn-IN": ["dev"],
        "mr-IN": ["soham", "rupali"],
        "gu-IN": ["pooja"],
        "pa-IN": ["rahul"],
        "ml-IN": ["roopa"],
        "od-IN": ["roopa"],
    }

    # Determine language code & speaker defaults
    code = language_code or "hi-IN"
    # Auto-detect Bengali script in text
    if any('\u0980' <= ch <= '\u09FF' for ch in text):
        code = "bn-IN"
    elif any('\u0900' <= ch <= '\u097F' for ch in text) and "bn" not in code:
        code = "hi-IN"

    if len(code) == 2:
        code = get_language_code(code)

    raw_speaker = (speaker or "").strip()
    # Strip any description in parentheses or legacy suffixes e.g. 'ritu (Viral Reels)' -> 'ritu'
    chosen_speaker = raw_speaker.split()[0].split("_")[0].lower() if raw_speaker else ""

    # Validate speaker against language catalog to prevent 400 Bad Request
    valid_list = VALID_SPEAKERS.get(code, ["roopa"])
    if chosen_speaker not in valid_list:
        chosen_speaker = valid_list[0]

    try:
        from sarvamai import SarvamAI
        client = SarvamAI(api_subscription_key=token)

        print(f"[Sarvam Bulbul] Synthesizing '{text[:25]}...' ({code}, speaker: {chosen_speaker}, model: {model})")
        res = client.text_to_speech.convert(
            text=text,
            language_code=code,
            speaker=chosen_speaker,
            model=model,
            pace=pace
        )

        if not res.audios:
            raise RuntimeError("Sarvam API returned empty audio list")

        audio_bytes = base64.b64decode(res.audios[0])

        out_file = Path(output_path)
        out_file.parent.mkdir(parents=True, exist_ok=True)
        out_file.write_bytes(audio_bytes)

        # Calculate duration using ffprobe
        duration = 0.0
        probe = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(out_file)],
            capture_output=True,
            text=True
        )
        if probe.returncode == 0 and probe.stdout.strip():
            duration = round(float(probe.stdout.strip()), 2)

        return {
            "status": "success",
            "provider": "sarvam",
            "model": model,
            "speaker": chosen_speaker,
            "language_code": code,
            "audio_path": str(out_file),
            "duration": duration,
            "text": text
        }

    except Exception as e:
        print(f"[Sarvam Error] {e}")
        raise
