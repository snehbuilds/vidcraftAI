import os
import httpx
from pathlib import Path
from typing import Optional, Dict, Any

async def synthesize_sarvam(
    text: str,
    output_path: str,
    api_key: Optional[str] = None,
    language_code: str = "hi-IN",
    speaker: str = "meera"
) -> Dict[str, Any]:
    """
    Synthesize speech via Sarvam AI's Bulbul text-to-speech API.
    """
    token = api_key or os.environ.get("SARVAM_API_KEY")
    if not token:
        # Fall back gracefully to Edge TTS if no API key is provided
        from .edge_tts_provider import synthesize_edge_tts
        print("[Sarvam] No API key found, falling back to Edge TTS hi-IN-SwaraNeural")
        return await synthesize_edge_tts(text=text, voice="hi-IN-SwaraNeural", output_path=output_path)

    url = "https://api.sarvam.ai/text-to-speech"
    headers = {
        "api-subscription-key": token,
        "Content-Type": "application/json"
    }
    payload = {
        "inputs": [text],
        "target_language_code": language_code,
        "speaker": speaker,
        "model": "bulbul:v1"
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        res = await client.post(url, headers=headers, json=payload)
        res.raise_for_status()
        data = res.json()
        import base64
        audio_bytes = base64.b64decode(data["audios"][0])
        
        out_file = Path(output_path)
        out_file.parent.mkdir(parents=True, exist_ok=True)
        out_file.write_bytes(audio_bytes)

    return {
        "status": "success",
        "provider": "sarvam",
        "audio_path": str(out_file),
        "text": text
    }
