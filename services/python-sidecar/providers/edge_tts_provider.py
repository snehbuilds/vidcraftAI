import os
import asyncio
import edge_tts
from pathlib import Path
from typing import Optional, Dict, Any

async def synthesize_edge_tts(
    text: str,
    voice: str = "hi-IN-SwaraNeural",
    output_path: Optional[str] = None,
    rate: str = "+0%",
    pitch: str = "+0Hz"
) -> Dict[str, Any]:
    """
    Synthesize speech using Microsoft Edge TTS neural voices.
    Fast, completely free, and high-fidelity for Hindi, Bengali, and English.
    """
    if not output_path:
        raise ValueError("output_path must be specified")
    
    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)

    communicate = edge_tts.Communicate(text=text, voice=voice, rate=rate, pitch=pitch)
    await communicate.save(str(out_file))

    # Calculate duration using ffprobe/ffmpeg if available or check file size
    duration = 0.0
    try:
        import soundfile as sf
        # If output is mp3, soundfile might need libsndfile with mp3 support, or we can use ffprobe
        import subprocess
        probe = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(out_file)],
            capture_output=True,
            text=True
        )
        if probe.returncode == 0 and probe.stdout.strip():
            duration = float(probe.stdout.strip())
    except Exception:
        pass

    return {
        "status": "success",
        "provider": "edge_tts",
        "voice": voice,
        "audio_path": str(out_file),
        "duration": duration,
        "text": text
    }
