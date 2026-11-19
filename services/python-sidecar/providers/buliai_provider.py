import os
import httpx
from pathlib import Path
from typing import Optional, Dict, Any

async def synthesize_buliai(
    text: str,
    output_path: str,
    api_key: Optional[str] = None,
    speaker: str = "bangla_female_1"
) -> Dict[str, Any]:
    """
    Synthesize speech via BuliAI's Native Bengali TTS API.
    """
    token = api_key or os.environ.get("BULIAI_API_KEY")
    if not token:
        # Fall back to Edge TTS bn-BD-NabanitaNeural
        from .edge_tts_provider import synthesize_edge_tts
        print("[BuliAI] No API key found, falling back to Edge TTS bn-BD-NabanitaNeural")
        return await synthesize_edge_tts(text=text, voice="bn-BD-NabanitaNeural", output_path=output_path)

    # If key exists, invoke endpoint
    url = "https://api.buliai.com/v1/tts"
    headers = {"Authorization": f"Bearer {token}"}
    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.post(url, headers=headers, json={"text": text, "voice": speaker})
        res.raise_for_status()
        out_file = Path(output_path)
        out_file.parent.mkdir(parents=True, exist_ok=True)
        out_file.write_bytes(res.content)

    return {
        "status": "success",
        "provider": "buliai",
        "audio_path": str(out_file),
        "text": text
    }


async def synthesize_elevenlabs(
    text: str,
    output_path: str,
    voice_id: str = "21m00Tcm4TlvDq8ikWAM",
    api_key: Optional[str] = None
) -> Dict[str, Any]:
    """
    Synthesize speech via ElevenLabs API.
    """
    token = api_key or os.environ.get("ELEVENLABS_API_KEY")
    if not token:
        # Fall back to Edge TTS en-US-GuyNeural
        from .edge_tts_provider import synthesize_edge_tts
        print("[ElevenLabs] No API key found, falling back to Edge TTS en-US-GuyNeural")
        return await synthesize_edge_tts(text=text, voice="en-US-GuyNeural", output_path=output_path)

    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
    headers = {
        "xi-api-key": token,
        "Content-Type": "application/json"
    }
    payload = {
        "text": text,
        "model_id": "eleven_multilingual_v2"
    }
    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.post(url, headers=headers, json=payload)
        res.raise_for_status()
        out_file = Path(output_path)
        out_file.parent.mkdir(parents=True, exist_ok=True)
        out_file.write_bytes(res.content)

    return {
        "status": "success",
        "provider": "elevenlabs",
        "audio_path": str(out_file),
        "text": text
    }
