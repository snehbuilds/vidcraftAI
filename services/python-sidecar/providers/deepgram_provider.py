import io
import wave
from pathlib import Path
from typing import Any, Dict, Optional

import httpx


def synthesize_deepgram_flux(
    text: str,
    output_path: str,
    api_key: Optional[str] = None,
    model: str = "flux-ajay-hi",
    speed: float = 1.0,
) -> Dict[str, Any]:
    """Generate mono 24 kHz WAV from Deepgram Flux batch TTS."""
    if not api_key:
        raise RuntimeError("Deepgram API key is not configured")
    if not model.startswith("flux-"):
        raise RuntimeError("Deepgram Flux requires a flux-{voice}-{language} model")
    response = httpx.post(
        "https://api.deepgram.com/v2/speak",
        params={"model": model, "encoding": "linear16", "sample_rate": 24000, "speed": max(0.5, min(1.5, speed))},
        headers={"Authorization": f"Token {api_key}", "Content-Type": "application/json"},
        json={"text": text},
        timeout=120.0,
    )
    response.raise_for_status()
    if not response.content:
        raise RuntimeError("Deepgram Flux returned empty audio")
    output = io.BytesIO()
    with wave.open(output, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(24000)
        wav.writeframes(response.content)
    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    out_file.write_bytes(output.getvalue())
    return {"status": "success", "provider": "deepgram-flux", "model": model, "audio_path": str(out_file), "text": text}
