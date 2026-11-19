import os
import time
import uuid
from pathlib import Path
from typing import Optional, List, Dict, Any

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from config import (
    HOST, PORT, CACHE_DIR, VOICE_CATALOG,
    SARVAM_API_KEY, BULIAI_API_KEY, ELEVENLABS_API_KEY
)
from providers.edge_tts_provider import synthesize_edge_tts
from providers.indicf5_provider import synthesize_indicf5
from providers.sarvam_provider import synthesize_sarvam
from providers.buliai_provider import synthesize_buliai, synthesize_elevenlabs
from tools.make_rms import generate_rms
from tools.aligner import transcribe_and_align

app = FastAPI(
    title="VideoAI Python AI Sidecar",
    description="Local Speech Synthesis, Lip-Sync RMS Extraction & Whisper Word Alignment Service",
    version="1.0.0"
)

# Enable CORS for Tauri frontend and local dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount audio cache directory for direct playback previews
AUDIO_OUTPUT_DIR = CACHE_DIR / "audio_renders"
AUDIO_OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/audio", StaticFiles(directory=str(AUDIO_OUTPUT_DIR)), name="audio")


# Request / Response Schemas
class TTSRequest(BaseModel):
    text: str = Field(..., description="Text to synthesize")
    provider: str = Field("edge_tts", description="edge_tts, indicf5, sarvam, buliai, elevenlabs")
    voice: Optional[str] = Field("hi-IN-SwaraNeural", description="Voice ID")
    rate: str = Field("+0%", description="Speech rate adjustment (e.g. +10%)")
    pitch: str = Field("+0Hz", description="Pitch adjustment")
    speed: float = Field(1.0, description="Speed multiplier for IndicF5")
    ref_audio: Optional[str] = Field(None, description="Path to reference audio for zero-shot cloning")
    ref_text: Optional[str] = Field(None, description="Transcript of reference audio")
    project_id: Optional[str] = Field(None, description="Project ID for organizing storage")


class RMSRequest(BaseModel):
    audio_path: str = Field(..., description="Path to audio file")
    fps: int = Field(30, description="Target animation FPS (default: 30)")
    output_path: Optional[str] = Field(None, description="Optional destination path for JSON")


class AlignRequest(BaseModel):
    audio_path: str = Field(..., description="Path to audio file")
    language: Optional[str] = Field("auto", description="hi, bn, en, or auto")
    model_size: str = Field("base", description="Whisper model: tiny, base, small, medium")
    vtt_path: Optional[str] = Field(None, description="Optional destination path for WebVTT")
    srt_path: Optional[str] = Field(None, description="Optional destination path for SRT")


class PipelineRequest(BaseModel):
    text: str = Field(..., description="Text to synthesize and align")
    provider: str = Field("edge_tts", description="TTS Provider")
    voice: Optional[str] = Field("hi-IN-SwaraNeural", description="Voice ID")
    language: Optional[str] = Field("hi", description="Language code")
    fps: int = Field(30, description="Animation FPS")
    speed: float = Field(1.0, description="Speed multiplier")


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "videoai-python-sidecar",
        "version": "1.0.0",
        "active_providers": ["edge_tts", "indicf5", "sarvam", "buliai", "elevenlabs"],
        "gpu_available": False, # Apple Silicon Metal acceleration via CPU/MPS
        "audio_dir": str(AUDIO_OUTPUT_DIR)
    }


@app.get("/voices")
def list_voices():
    """Return all available voice presets by language and engine."""
    return VOICE_CATALOG


@app.post("/tts/synthesize")
async def synthesize(req: TTSRequest):
    """Synthesize speech audio from text using the chosen engine."""
    job_id = uuid.uuid4().hex[:10]
    out_ext = "wav" if req.provider == "indicf5" else "mp3"
    out_filename = f"tts_{job_id}.{out_ext}"
    out_path = str(AUDIO_OUTPUT_DIR / out_filename)

    try:
        if req.provider == "edge_tts":
            voice = req.voice or "hi-IN-SwaraNeural"
            result = await synthesize_edge_tts(
                text=req.text,
                voice=voice,
                output_path=out_path,
                rate=req.rate,
                pitch=req.pitch
            )
        elif req.provider == "indicf5":
            result = synthesize_indicf5(
                text=req.text,
                output_path=out_path,
                ref_audio_path=req.ref_audio,
                ref_text=req.ref_text,
                speed=req.speed
            )
        elif req.provider == "sarvam":
            result = await synthesize_sarvam(
                text=req.text,
                output_path=out_path,
                api_key=SARVAM_API_KEY
            )
        elif req.provider == "buliai":
            result = await synthesize_buliai(
                text=req.text,
                output_path=out_path,
                api_key=BULIAI_API_KEY
            )
        elif req.provider == "elevenlabs":
            result = await synthesize_elevenlabs(
                text=req.text,
                output_path=out_path,
                voice_id=req.voice or "21m00Tcm4TlvDq8ikWAM",
                api_key=ELEVENLABS_API_KEY
            )
        else:
            raise HTTPException(status_code=400, detail=f"Unsupported provider: {req.provider}")

        # Add public HTTP stream URL for web UI preview
        result["stream_url"] = f"http://{HOST}:{PORT}/audio/{out_filename}"
        return result

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/audio/rms")
def extract_rms(req: RMSRequest):
    """Generate 30fps RMS loudness curve for mouth animation."""
    if not os.path.exists(req.audio_path):
        raise HTTPException(status_code=404, detail="Audio file not found")
    try:
        curve = generate_rms(req.audio_path, output_path=req.output_path, fps=req.fps)
        return {
            "status": "success",
            "audio_path": req.audio_path,
            "fps": req.fps,
            "frame_count": len(curve),
            "duration_sec": round(len(curve) / req.fps, 2),
            "rms_curve": curve
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/audio/align")
def align_audio(req: AlignRequest):
    """Transcribe audio with word-level timestamps, generating VTT/SRT subtitles."""
    if not os.path.exists(req.audio_path):
        raise HTTPException(status_code=404, detail="Audio file not found")
    try:
        result = transcribe_and_align(
            audio_path=req.audio_path,
            language=req.language,
            model_size=req.model_size,
            vtt_path=req.vtt_path,
            srt_path=req.srt_path
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/pipeline/voice-studio")
async def voice_studio_pipeline(req: PipelineRequest):
    """
    All-in-one studio pipeline:
    1. Synthesizes voice audio (Edge-TTS, IndicF5, etc.)
    2. Computes normalized 30fps RMS curve for character lip-sync
    3. Transcribes word-level timestamps and generates WebVTT & SRT subtitles
    """
    job_id = uuid.uuid4().hex[:10]
    out_ext = "wav" if req.provider == "indicf5" else "mp3"
    audio_file = AUDIO_OUTPUT_DIR / f"studio_{job_id}.{out_ext}"
    rms_file = AUDIO_OUTPUT_DIR / f"studio_{job_id}_rms.json"
    vtt_file = AUDIO_OUTPUT_DIR / f"studio_{job_id}.vtt"
    srt_file = AUDIO_OUTPUT_DIR / f"studio_{job_id}.srt"

    # Step 1: Synthesize
    tts_req = TTSRequest(
        text=req.text,
        provider=req.provider,
        voice=req.voice,
        speed=req.speed
    )
    synth_res = await synthesize(tts_req)
    audio_path = synth_res["audio_path"]

    # Step 2: Compute RMS
    rms_curve = generate_rms(audio_path, output_path=str(rms_file), fps=req.fps)

    # Step 3: Align subtitles
    align_res = transcribe_and_align(
        audio_path=audio_path,
        language=req.language,
        model_size="base",
        vtt_path=str(vtt_file),
        srt_path=str(srt_file)
    )

    return {
        "status": "success",
        "job_id": job_id,
        "audio_path": audio_path,
        "stream_url": synth_res.get("stream_url"),
        "duration": synth_res.get("duration", align_res.get("duration")),
        "rms_path": str(rms_file),
        "rms_frame_count": len(rms_curve),
        "vtt_path": str(vtt_file),
        "srt_path": str(srt_file),
        "vtt_content": align_res.get("vtt"),
        "words": align_res.get("words", [])
    }


if __name__ == "__main__":
    import uvicorn
    print(f"Starting VideoAI Python AI Sidecar on {HOST}:{PORT}...")
    uvicorn.run("main:app", host=HOST, port=PORT, reload=False, log_level="info")
