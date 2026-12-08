import os
import re
import json
import time
import uuid
import shutil
import base64
import subprocess
from pathlib import Path
from typing import Optional, List, Dict, Any

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field

from config import (
    HOST, PORT, CACHE_DIR, VOICE_CATALOG, WORKSPACE_DIR,
    get_sarvam_api_key, get_deepgram_api_key, BULIAI_API_KEY, ELEVENLABS_API_KEY
)
from providers.edge_tts_provider import synthesize_edge_tts
from providers.indicf5_provider import synthesize_indicf5
from providers.sarvam_provider import synthesize_sarvam
from providers.buliai_provider import synthesize_buliai, synthesize_elevenlabs
from providers.deepgram_provider import synthesize_deepgram_flux
from tools.make_rms import generate_rms
from tools.aligner import transcribe_and_align
from tools.video_exporter import export_project_video
from tools.cartoon import CartoonRender, TEMPLATE as CARTOON_TEMPLATE, router as cartoon_router
from torque_bridge import router as torque_router

app = FastAPI(
    title="VidCraft Python AI Sidecar",
    description="Local Speech Synthesis, Lip-Sync RMS Extraction & Whisper Word Alignment Service for VidCraft",
    version="1.0.0"
)
app.include_router(torque_router)
app.include_router(cartoon_router, prefix="/ai/cartoon")
app.mount("/ai/cartoon/player", StaticFiles(directory=str(CARTOON_TEMPLATE), html=True), name="cartoon-player")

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

# Mount video renders directory
RENDERS_DIR = WORKSPACE_DIR / "renders"
RENDERS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/renders", StaticFiles(directory=str(RENDERS_DIR)), name="renders")

# Mount projects media directory
PROJECTS_DIR = WORKSPACE_DIR / "projects"
PROJECTS_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/projects-media", StaticFiles(directory=str(PROJECTS_DIR)), name="projects-media")

# Mount AI scene backgrounds directory
AI_SCENES_DIR = CACHE_DIR / "ai_scenes"
AI_SCENES_DIR.mkdir(parents=True, exist_ok=True)
app.mount("/ai/scenes", StaticFiles(directory=str(AI_SCENES_DIR)), name="ai_scenes")


# Request / Response Schemas
class TTSRequest(BaseModel):
    text: str = Field(..., description="Text to synthesize")
    provider: str = Field("edge_tts", description="edge_tts, indicf5, sarvam, deepgram-flux, buliai, elevenlabs")
    voice: Optional[str] = Field("hi-IN-SwaraNeural", description="Voice ID or Speaker")
    language_code: Optional[str] = Field(None, description="Language code (e.g. hi-IN, bn-IN, en-IN, ta-IN)")
    rate: str = Field("+0%", description="Speech rate adjustment (e.g. +10%)")
    pitch: str = Field("+0Hz", description="Pitch adjustment")
    speed: float = Field(1.0, description="Speed multiplier for IndicF5")
    ref_audio: Optional[str] = Field(None, description="Path to reference audio for zero-shot cloning")
    ref_text: Optional[str] = Field(None, description="Transcript of reference audio")
    project_id: Optional[str] = Field(None, description="Project ID for organizing storage")


class ApiKeyUpdateRequest(BaseModel):
    provider: str = Field(..., description="Provider name (e.g. sarvam)")
    api_key: str = Field(..., description="API Key value")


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
    align_subtitles: bool = True


class VoiceSegment(BaseModel):
    text: str
    voice: Optional[str] = None
    rate: str = "+0%"
    pitch: str = "+0Hz"
    speaker: Optional[str] = None
    ref_audio: Optional[str] = None
    ref_text: Optional[str] = None
    title: Optional[str] = None
    environment: Optional[str] = None
    start: Optional[float] = None
    end: Optional[float] = None


class MultiVoicePipelineRequest(BaseModel):
    segments: List[VoiceSegment]
    provider: str = Field("edge_tts", description="TTS Provider")
    default_voice: Optional[str] = Field("hi-IN-MadhurNeural")
    language: Optional[str] = Field("hi")
    fps: int = Field(30)
    speed: float = Field(1.0)


class AudioUploadRequest(BaseModel):
    filename: str = Field(..., description="Original audio filename")
    data_base64: str = Field(..., description="Base64-encoded audio bytes")
    fps: int = Field(30, description="Target animation FPS for RMS extraction")


@app.get("/health")
def health():
    return {
        "status": "healthy",
        "service": "videoai-python-sidecar",
        "version": "1.0.0",
        "active_providers": ["edge_tts", "indicf5", "sarvam", "deepgram-flux", "buliai", "elevenlabs"],
        "gpu_available": False, # Apple Silicon Metal acceleration via CPU/MPS
        "audio_dir": str(AUDIO_OUTPUT_DIR)
    }


@app.get("/voices")
def list_voices():
    """Return all available voice presets by language and engine."""
    return VOICE_CATALOG


@app.get("/settings/api-keys")
def get_api_keys_status():
    sarvam_k = get_sarvam_api_key()
    return {
        "sarvam": {
            "configured": bool(sarvam_k),
            "masked": f"{sarvam_k[:7]}...{sarvam_k[-4:]}" if len(sarvam_k) > 10 else ("Configured" if sarvam_k else "")
        },
        "deepgram": {
            "configured": bool(get_deepgram_api_key()),
            "masked": f"{get_deepgram_api_key()[:6]}..." if get_deepgram_api_key() else ""
        },
        "buliai": {
            "configured": bool(BULIAI_API_KEY),
            "masked": f"{BULIAI_API_KEY[:6]}..." if BULIAI_API_KEY else ""
        },
        "elevenlabs": {
            "configured": bool(ELEVENLABS_API_KEY),
            "masked": f"{ELEVENLABS_API_KEY[:6]}..." if ELEVENLABS_API_KEY else ""
        }
    }


@app.post("/settings/api-keys")
def update_api_key(req: ApiKeyUpdateRequest):
    if req.provider in ("sarvam", "deepgram"):
        clean_key = req.api_key.strip()
        if not clean_key or clean_key == "CONFIGURED" or "..." in clean_key:
            return {"status": "error", "message": f"Please enter a valid {req.provider.title()} API key"}
        env_name = "SARVAM_API_KEY" if req.provider == "sarvam" else "DEEPGRAM_API_KEY"
        os.environ[env_name] = clean_key
        # Persist to workspace .env
        env_file = WORKSPACE_DIR / ".env"
        lines = []
        if env_file.exists():
            for l in env_file.read_text().splitlines():
                if not l.startswith(f"{env_name}="):
                    lines.append(l)
        lines.append(f"{env_name}={clean_key}")
        env_file.write_text("\n".join(lines) + "\n")
        return {"status": "success", "provider": req.provider, "message": f"{req.provider.title()} API key saved successfully!"}
    else:
        return {"status": "error", "message": f"Unsupported provider: {req.provider}"}


@app.post("/tts/synthesize")
async def synthesize(req: TTSRequest):
    """Synthesize speech audio from text using the chosen engine."""
    job_id = uuid.uuid4().hex[:10]
    prov = req.provider.replace("-", "_").lower()
    out_ext = "wav" if prov == "indicf5" else "mp3"
    out_filename = f"tts_{job_id}.{out_ext}"
    out_path = str(AUDIO_OUTPUT_DIR / out_filename)

    try:
        if prov == "edge_tts":
            short_map = {
                "swara": "hi-IN-SwaraNeural",
                "madhur": "hi-IN-MadhurNeural",
                "nabanita": "bn-BD-NabanitaNeural",
                "pradeep": "bn-BD-PradeepNeural",
                "tanishaa": "bn-IN-TanishaaNeural",
                "bashkar": "bn-IN-BashkarNeural",
                "jenny": "en-US-JennyNeural",
                "guy": "en-US-GuyNeural",
                "neerja": "en-IN-NeerjaNeural",
                "prabhat": "en-IN-PrabhatNeural",
            }
            voice = (req.voice or "").strip()
            if voice.lower() in short_map:
                voice = short_map[voice.lower()]
            elif not voice or "Neural" not in voice:
                if any('\u0980' <= ch <= '\u09FF' for ch in req.text):
                    voice = "bn-IN-TanishaaNeural"
                elif any('\u0900' <= ch <= '\u097F' for ch in req.text):
                    voice = "hi-IN-SwaraNeural"
                else:
                    voice = "en-US-JennyNeural"
            result = await synthesize_edge_tts(
                text=req.text,
                voice=voice,
                output_path=out_path,
                rate=req.rate,
                pitch=req.pitch
            )
        elif prov == "indicf5":
            result = synthesize_indicf5(
                text=req.text,
                output_path=out_path,
                ref_audio_path=req.ref_audio,
                ref_text=req.ref_text,
                speed=req.speed
            )
        elif prov == "sarvam":
            result = await synthesize_sarvam(
                text=req.text,
                output_path=out_path,
                language_code=req.language_code,
                speaker=req.voice,
                api_key=get_sarvam_api_key()
            )
        elif prov == "deepgram_flux":
            result = synthesize_deepgram_flux(
                text=req.text,
                output_path=out_path.replace('.mp3', '.wav'),
                api_key=get_deepgram_api_key(),
                model=req.voice or "flux-ajay-hi",
                speed=req.speed,
            )
            out_filename = Path(result["audio_path"]).name
        elif prov == "buliai":
            result = await synthesize_buliai(
                text=req.text,
                output_path=out_path,
                api_key=BULIAI_API_KEY
            )
        elif prov == "elevenlabs":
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
    rms_file = AUDIO_OUTPUT_DIR / f"studio_{job_id}_rms.json"
    vtt_file = AUDIO_OUTPUT_DIR / f"studio_{job_id}.vtt"
    srt_file = AUDIO_OUTPUT_DIR / f"studio_{job_id}.srt"

    # Step 1: Synthesize
    tts_req = TTSRequest(
        text=req.text,
        provider=req.provider,
        voice=req.voice,
        language_code=req.language,
        speed=req.speed
    )
    synth_res = await synthesize(tts_req)
    audio_path = synth_res["audio_path"]

    # Step 2: Compute RMS
    rms_curve = generate_rms(audio_path, output_path=str(rms_file), fps=req.fps)

    result = {
        "status": "success",
        "job_id": job_id,
        "audio_path": audio_path,
        "stream_url": synth_res.get("stream_url"),
        "duration": synth_res.get("duration") or len(rms_curve) / req.fps,
        "rms_path": str(rms_file),
        "rms_frame_count": len(rms_curve),
    }
    if not req.align_subtitles:
        return result

    align_lang = req.language
    if any('\u0980' <= ch <= '\u09FF' for ch in req.text):
        align_lang = "bn"
    elif any('\u0900' <= ch <= '\u097F' for ch in req.text):
        align_lang = "hi"

    align_res = transcribe_and_align(
        audio_path=audio_path,
        language=align_lang or "auto",
        model_size="base",
        vtt_path=str(vtt_file),
        srt_path=str(srt_file)
    )
    return {
        **result,
        "vtt_path": str(vtt_file),
        "srt_path": str(srt_file),
        "vtt_content": align_res.get("vtt"),
        "words": align_res.get("words", [])
    }


@app.post("/voice/upload")
def upload_audio(req: AudioUploadRequest):
    """Save an uploaded voiceover audio file, probe its duration, and extract 30fps RMS curve."""
    job_id = uuid.uuid4().hex[:10]
    ext = Path(req.filename).suffix.lower() or ".mp3"
    if ext not in {".mp3", ".wav", ".m4a", ".aac", ".ogg", ".flac", ".webm"}:
        ext = ".mp3"

    raw_b64 = req.data_base64.split(",", 1)[-1]
    try:
        audio_bytes = base64.b64decode(raw_b64)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid base64 audio payload: {e}")

    out_filename = f"upload_{job_id}{ext}"
    audio_file = AUDIO_OUTPUT_DIR / out_filename
    audio_file.write_bytes(audio_bytes)

    duration = 0.0
    try:
        probe = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(audio_file)],
            capture_output=True, text=True
        )
        if probe.returncode == 0 and probe.stdout.strip():
            duration = round(float(probe.stdout.strip()), 2)
    except Exception:
        pass

    rms_file = AUDIO_OUTPUT_DIR / f"upload_{job_id}_rms.json"
    rms_curve = generate_rms(str(audio_file), output_path=str(rms_file), fps=req.fps)

    return {
        "status": "success",
        "job_id": job_id,
        "audio_path": str(audio_file),
        "stream_url": f"http://{HOST}:{PORT}/audio/{out_filename}",
        "duration": duration,
        "rms_path": str(rms_file),
        "rms_frame_count": len(rms_curve),
    }


@app.post("/pipeline/voice-studio-multi")
async def voice_studio_multi_pipeline(req: MultiVoicePipelineRequest):
    """
    Multi-character TTS pipeline:
    Synthesizes each segment with its assigned voice/pitch/rate, concatenates via FFmpeg,
    extracts 30fps RMS curve, and returns updated cues with exact start/end timestamps.
    """
    if not req.segments:
        raise HTTPException(status_code=400, detail="segments list cannot be empty")

    job_id = uuid.uuid4().hex[:10]
    work_dir = AUDIO_OUTPUT_DIR / f"multi_{job_id}"
    work_dir.mkdir(parents=True, exist_ok=True)

    prov = req.provider.replace("-", "_").lower()
    segment_files: List[Path] = []
    updated_cues: List[Dict[str, Any]] = []
    cur_t = 0.0

    for idx, seg in enumerate(req.segments):
        text = (seg.text or "").strip()
        if not text:
            continue

        seg_ext = "wav" if prov == "indicf5" else "mp3"
        seg_path = work_dir / f"seg_{idx:03d}.{seg_ext}"
        seg_voice = seg.voice or req.default_voice or "hi-IN-MadhurNeural"

        seg_ref_audio = seg.ref_audio
        seg_ref_text = seg.ref_text
        if prov == "indicf5" and not seg_ref_audio:
            prompts_dir = Path(__file__).resolve().parent / "prompts"
            if any(k in (seg_voice + " " + (seg.speaker or "")).lower() for k in ("madhur", "pradeep", "bashkar", "male", "char1", "mar_m")):
                seg_ref_audio = str(prompts_dir / "MAR_M_WIKI_00001.wav")
                seg_ref_text = seg_ref_text or "या प्रथाला १९७५ पासून भारतीय दंड संहिता धारा ४२८ व ४२९ च्या अंतर्गत निषिद्ध केले"
            else:
                seg_ref_audio = str(prompts_dir / "PAN_F_HAPPY_00001.wav")

        tts_req = TTSRequest(
            text=text,
            provider=req.provider,
            voice=seg_voice,
            language_code=req.language,
            rate=seg.rate or "+0%",
            pitch=seg.pitch or "+0Hz",
            ref_audio=seg_ref_audio,
            ref_text=seg_ref_text,
            speed=req.speed,
        )
        # Write directly to seg_path by calling edge_tts or moving synthesized file
        if prov == "edge_tts":
            synth_res = await synthesize_edge_tts(
                text=text,
                voice=seg_voice if "Neural" in seg_voice else (
                    "hi-IN-MadhurNeural" if "madhur" in seg_voice.lower() else
                    "hi-IN-SwaraNeural" if "swara" in seg_voice.lower() else
                    seg_voice
                ),
                output_path=str(seg_path),
                rate=seg.rate or "+0%",
                pitch=seg.pitch or "+0Hz",
            )
        else:
            synth_res = await synthesize(tts_req)
            shutil.move(synth_res["audio_path"], str(seg_path))

        seg_dur = float(synth_res.get("duration") or 0.0)
        if seg_dur <= 0.0:
            probe = subprocess.run(
                ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(seg_path)],
                capture_output=True, text=True
            )
            if probe.returncode == 0 and probe.stdout.strip():
                seg_dur = float(probe.stdout.strip())
        seg_dur = max(0.3, seg_dur)

        segment_files.append(seg_path)
        start_t = round(cur_t, 2)
        end_t = round(cur_t + seg_dur, 2)
        cur_t = end_t

        updated_cues.append({
            "start": start_t,
            "end": end_t,
            "text": text,
            "title": seg.title or f"Scene {len(updated_cues) + 1}",
            "speaker": seg.speaker,
            "voice": seg_voice,
            "pitch": seg.pitch or "+0Hz",
            "rate": seg.rate or "+0%",
            "environment": seg.environment,
        })

    if not segment_files:
        raise HTTPException(status_code=400, detail="No valid text segments to synthesize")

    concat_list = work_dir / "concat.txt"
    concat_list.write_text("\n".join(f"file '{p.resolve()}'" for p in segment_files), encoding="utf-8")

    out_filename = f"studio_multi_{job_id}.mp3"
    out_audio = AUDIO_OUTPUT_DIR / out_filename
    subprocess.run(
        [
            "ffmpeg", "-y", "-f", "concat", "-safe", "0",
            "-i", str(concat_list),
            "-c:a", "libmp3lame", "-b:a", "192k", "-ar", "44100", "-ac", "1",
            str(out_audio)
        ],
        check=True, capture_output=True
    )

    shutil.rmtree(work_dir, ignore_errors=True)

    rms_file = AUDIO_OUTPUT_DIR / f"studio_multi_{job_id}_rms.json"
    rms_curve = generate_rms(str(out_audio), output_path=str(rms_file), fps=req.fps)

    return {
        "status": "success",
        "job_id": job_id,
        "audio_path": str(out_audio),
        "stream_url": f"http://{HOST}:{PORT}/audio/{out_filename}",
        "duration": round(cur_t, 2),
        "rms_path": str(rms_file),
        "rms_frame_count": len(rms_curve),
        "cues": updated_cues,
    }


class ProjectSaveRequest(BaseModel):
    project_id: str
    project_name: str
    cues: List[Dict[str, Any]]
    audio_path: Optional[str] = None
    rms_path: Optional[str] = None
    duration: Optional[float] = None
    aspect: Optional[str] = "9:16"
    style: Optional[str] = "tech"
    lang: Optional[str] = "hi"
    provider: Optional[str] = "sarvam"
    voice: Optional[str] = "roopa"


@app.post("/projects/save")
def save_project(req: ProjectSaveRequest):
    """Save project assets (voiceover audio, subtitles, manifest) in workspace and user Movies."""
    safe_name = re.sub(r'[^a-zA-Z0-9_\u0980-\u09FF\u0900-\u097F]', '_', req.project_name).strip('_') or req.project_id

    # 1. Workspace project directory
    proj_dir = PROJECTS_DIR / req.project_id
    proj_dir.mkdir(parents=True, exist_ok=True)

    # 2. User Movies/VidCraft/Projects directory
    movies_proj_dir = Path.home() / "Movies" / "VidCraft" / "Projects" / safe_name
    movies_proj_dir.mkdir(parents=True, exist_ok=True)

    local_audio_path = None
    if req.audio_path and os.path.exists(req.audio_path):
        target_audio = proj_dir / "voiceover.mp3"
        shutil.copy2(req.audio_path, target_audio)
        shutil.copy2(req.audio_path, movies_proj_dir / "voiceover.mp3")
        local_audio_path = str(target_audio)

    if req.rms_path and os.path.exists(req.rms_path):
        shutil.copy2(req.rms_path, proj_dir / "rms.json")
        shutil.copy2(req.rms_path, movies_proj_dir / "rms.json")

    # Generate SRT and VTT
    srt_lines = []
    vtt_lines = ["WEBVTT\n"]
    for i, c in enumerate(req.cues):
        s = c.get("start", 0.0)
        e = c.get("end", 0.0)
        txt = c.get("text", "")
        ms_s = int(s * 1000)
        ms_e = int(e * 1000)
        tc_srt_s = f"{ms_s//3600000:02d}:{(ms_s//60000)%60:02d}:{(ms_s//1000)%60:02d},{ms_s%1000:03d}"
        tc_srt_e = f"{ms_e//3600000:02d}:{(ms_e//60000)%60:02d}:{(ms_e//1000)%60:02d},{ms_e%1000:03d}"
        tc_vtt_s = f"{ms_s//3600000:02d}:{(ms_s//60000)%60:02d}:{(ms_s//1000)%60:02d}.{ms_s%1000:03d}"
        tc_vtt_e = f"{ms_e//3600000:02d}:{(ms_e//60000)%60:02d}:{(ms_e//1000)%60:02d}.{ms_e%1000:03d}"
        srt_lines.append(f"{i+1}\n{tc_srt_s} --> {tc_srt_e}\n{txt}\n")
        vtt_lines.append(f"{tc_vtt_s} --> {tc_vtt_e}\n{txt}\n")

    (proj_dir / "subtitles.srt").write_text("\n".join(srt_lines), encoding="utf-8")
    (proj_dir / "subtitles.vtt").write_text("\n".join(vtt_lines), encoding="utf-8")
    (movies_proj_dir / "subtitles.srt").write_text("\n".join(srt_lines), encoding="utf-8")
    (movies_proj_dir / "subtitles.vtt").write_text("\n".join(vtt_lines), encoding="utf-8")

    manifest = req.dict()
    manifest["saved_at"] = time.time()
    manifest["local_audio_path"] = local_audio_path
    manifest["project_dir"] = str(proj_dir)
    manifest["movies_dir"] = str(movies_proj_dir)

    (proj_dir / "project.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")
    (movies_proj_dir / "project.json").write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding="utf-8")

    return {
        "status": "success",
        "project_id": req.project_id,
        "project_dir": str(proj_dir),
        "movies_dir": str(movies_proj_dir),
        "audio_path": local_audio_path or req.audio_path,
        "stream_url": f"http://{HOST}:{PORT}/projects-media/{req.project_id}/voiceover.mp3" if local_audio_path else None
    }


class ExportVideoRequest(BaseModel):
    project_name: str
    aspect: str = Field("9:16", description="9:16, 16:9, or 1:1")
    style: str = Field("tech", description="tech, folk, noir, motion, deep, clean, gsap, etc.")
    cues: List[Dict[str, Any]]
    preserve_cue_timing: bool = False
    audio_path: Optional[str] = None
    duration: Optional[float] = None
    fps: int = 30
    quality: str = "1080p"
    project_id: Optional[str] = None
    page_name: Optional[str] = None
    series_tracker: Optional[str] = None
    cartoon: Optional[CartoonRender] = None
    use_agy: bool = False
    agy_account: Optional[str] = None


@app.post("/render/export-video")
def render_export(req: ExportVideoRequest):
    """Render broadcast MP4 video with Apple Silicon VideoToolbox GPU acceleration."""
    try:
        res = export_project_video(
            project_name=req.project_name,
            aspect=req.aspect,
            style=req.style,
            cues=req.cues,
            audio_path=req.audio_path,
            preserve_cue_timing=req.preserve_cue_timing,
            duration=req.duration,
            fps=req.fps,
            quality=req.quality,
            output_dir=str(RENDERS_DIR),
            project_id=req.project_id,
            page_name=req.page_name,
            series_tracker=req.series_tracker,
            cartoon=req.cartoon,
            use_agy=req.use_agy,
            agy_account=req.agy_account,
        )
        res["stream_url"] = f"http://{HOST}:{PORT}/renders/{res['filename']}"
        return res
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


RENDER_JOBS: Dict[str, Dict[str, Any]] = {}


@app.post("/render/export-video-async")
def render_export_async(req: ExportVideoRequest):
    """Start non-blocking MP4 render and return job_id for live progress polling."""
    import threading
    job_id = uuid.uuid4().hex[:10]
    RENDER_JOBS[job_id] = {
        "job_id": job_id,
        "status": "running",
        "percent": 2,
        "step": "queued",
        "message": "Starting render job...",
        "error": None,
        "warning": None,
        "result": None,
    }

    def _cb(pct: int, step: str, msg: str):
        RENDER_JOBS[job_id].update({
            "percent": max(0, min(100, int(pct))),
            "step": step,
            "message": msg,
        })

    def _run():
        try:
            res = export_project_video(
                project_name=req.project_name,
                aspect=req.aspect,
                style=req.style,
                cues=req.cues,
                audio_path=req.audio_path,
                preserve_cue_timing=req.preserve_cue_timing,
                duration=req.duration,
                fps=req.fps,
                quality=req.quality,
                output_dir=str(RENDERS_DIR),
                project_id=req.project_id,
                page_name=req.page_name,
                series_tracker=req.series_tracker,
                cartoon=req.cartoon,
                use_agy=req.use_agy,
                agy_account=req.agy_account,
                progress_cb=_cb,
            )
            res["stream_url"] = f"http://{HOST}:{PORT}/renders/{res['filename']}"
            warn = None
            if res.get("agy_status") == "fallback" and res.get("agy_message"):
                warn = f"Antigravity fallback used: {res['agy_message'][:180]}"
            RENDER_JOBS[job_id].update({
                "status": "done",
                "percent": 100,
                "step": "done",
                "message": f"Rendered {res['filename']} ({res['filesize_mb']} MB)",
                "warning": warn,
                "result": res,
            })
        except Exception as e:
            RENDER_JOBS[job_id].update({
                "status": "error",
                "step": "error",
                "message": "Render failed",
                "error": str(e),
            })

    threading.Thread(target=_run, daemon=True).start()
    return {"status": "started", "job_id": job_id}


@app.get("/render/progress/{job_id}")
def get_render_progress(job_id: str):
    """Poll live render progress percentage and any warnings/errors."""
    if job_id not in RENDER_JOBS:
        raise HTTPException(status_code=404, detail="Render job not found")
    return RENDER_JOBS[job_id]


@app.get("/render/jobs")
def list_renders():
    """List completed renders."""
    items = []
    for f in RENDERS_DIR.glob("*.mp4"):
        stat = f.stat()
        items.append({
            "filename": f.name,
            "path": str(f),
            "size_mb": round(stat.st_size / (1024 * 1024), 2),
            "created_at": stat.st_mtime,
            "stream_url": f"http://{HOST}:{PORT}/renders/{f.name}"
        })
    items.sort(key=lambda x: x["created_at"], reverse=True)
    return {"status": "success", "renders": items}


class GenerateSceneRequest(BaseModel):
    prompt: str
    aspect: str = Field("9:16", description="9:16 or 16:9")
    style_hint: Optional[str] = "warm detailed illustration, 8k quality, cinematic lighting, vertical 9:16 background scenery, clean empty room without people"


class MediaUploadRequest(BaseModel):
    filename: str
    data_base64: str


class FindImageRequest(BaseModel):
    query: str
    aspect: str = Field("9:16", description="9:16, 16:9, or 1:1")


@app.post("/media/upload")
def upload_media_image(req: MediaUploadRequest):
    """Save an uploaded image to AI_SCENES_DIR so Chrome CDP and Studio can load it via HTTP."""
    import base64
    import uuid

    raw = req.data_base64.split(",", 1)[1] if "," in req.data_base64 else req.data_base64
    try:
        data = base64.b64decode(raw)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid base64 image: {exc}")

    ext = Path(req.filename).suffix.lower()
    if ext not in {".jpg", ".jpeg", ".png", ".webp", ".gif"}:
        ext = ".jpg"

    filename = f"upload_{uuid.uuid4().hex[:10]}{ext}"
    file_full = AI_SCENES_DIR / filename
    file_full.write_bytes(data)

    return {
        "status": "success",
        "filename": filename,
        "local_path": str(file_full),
        "stream_url": f"http://{HOST}:{PORT}/ai/scenes/{filename}",
    }


@app.post("/ai/find-image")
def find_and_download_image(req: FindImageRequest):
    """Search the web for a real image matching query, download it locally, and return its stream_url."""
    import json
    import re
    import ssl
    import urllib.parse
    import urllib.request
    import uuid

    query = req.query.strip()
    if not query:
        raise HTTPException(status_code=400, detail="Query is required.")

    ssl_ctx = ssl.create_default_context()
    ssl_ctx.check_hostname = False
    ssl_ctx.verify_mode = ssl.CERT_NONE
    headers = {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
    }

    candidate_urls: list[str] = []

    # 1. Try DuckDuckGo Image Search
    try:
        q_enc = urllib.parse.quote(query)
        page_req = urllib.request.Request(f"https://duckduckgo.com/?q={q_enc}&iax=images&ia=images", headers=headers)
        with urllib.request.urlopen(page_req, timeout=12, context=ssl_ctx) as resp:
            html = resp.read().decode("utf-8", errors="ignore")
        vqd_match = re.search(r'vqd=["\']?([^"\'&]+)', html)
        if vqd_match:
            vqd = urllib.parse.quote(vqd_match.group(1))
            api_url = f"https://duckduckgo.com/i.js?l=us-en&o=json&q={q_enc}&vqd={vqd}&f=,,,&p=1"
            api_req = urllib.request.Request(api_url, headers={**headers, "Referer": "https://duckduckgo.com/"})
            with urllib.request.urlopen(api_req, timeout=12, context=ssl_ctx) as resp:
                data = json.loads(resp.read().decode("utf-8", errors="ignore"))
            for item in data.get("results", []):
                img_u = item.get("image")
                if img_u and img_u.startswith("http"):
                    candidate_urls.append(img_u)
    except Exception as ex:
        print(f"[AI Find Image] DuckDuckGo search error: {ex}")

    # 2. Fallback: Wikimedia Commons image search
    if not candidate_urls:
        try:
            q_enc = urllib.parse.quote(query)
            wiki_url = (
                "https://commons.wikimedia.org/w/api.php?action=query&generator=search"
                f"&gsrsearch={q_enc}&gsrnamespace=6&gsrlimit=6&prop=imageinfo&iiprop=url&format=json"
            )
            wiki_req = urllib.request.Request(wiki_url, headers=headers)
            with urllib.request.urlopen(wiki_req, timeout=12, context=ssl_ctx) as resp:
                wdata = json.loads(resp.read().decode("utf-8", errors="ignore"))
            pages = (wdata.get("query") or {}).get("pages") or {}
            for page in pages.values():
                for info in page.get("imageinfo") or []:
                    u = info.get("url")
                    if u and any(u.lower().endswith(ext) for ext in (".jpg", ".jpeg", ".png", ".webp")):
                        candidate_urls.append(u)
        except Exception as ex:
            print(f"[AI Find Image] Wikimedia search error: {ex}")

    # 3. Download first valid image (> 4 KB)
    for img_url in candidate_urls[:10]:
        try:
            dl_req = urllib.request.Request(img_url, headers=headers)
            with urllib.request.urlopen(dl_req, timeout=15, context=ssl_ctx) as resp:
                content_type = (resp.headers.get("Content-Type") or "").lower()
                raw = resp.read()
                if len(raw) < 4096:
                    continue
                ext = ".jpg"
                if "png" in content_type or img_url.lower().endswith(".png"):
                    ext = ".png"
                elif "webp" in content_type or img_url.lower().endswith(".webp"):
                    ext = ".webp"
                filename = f"found_{uuid.uuid4().hex[:10]}{ext}"
                file_full = AI_SCENES_DIR / filename
                file_full.write_bytes(raw)
                return {
                    "status": "success",
                    "filename": filename,
                    "source_url": img_url,
                    "local_path": str(file_full),
                    "stream_url": f"http://{HOST}:{PORT}/ai/scenes/{filename}",
                }
        except Exception:
            continue

    raise HTTPException(status_code=404, detail=f"No downloadable images found for '{query}'. Try a simpler search or upload an image.")


@app.post("/ai/generate-scene")
def generate_ai_scene(req: GenerateSceneRequest):
    """Generates an AI background illustration using Flux / Pollinations with fallback."""
    import urllib.parse
    import urllib.request
    import uuid
    import random
    import ssl
    import traceback

    ssl_ctx = ssl.create_default_context()
    ssl_ctx.check_hostname = False
    ssl_ctx.verify_mode = ssl.CERT_NONE

    w = 1080 if req.aspect == "9:16" else 1920
    h = 1920 if req.aspect == "9:16" else 1080
    filename = f"scene_{uuid.uuid4().hex[:10]}.jpg"
    file_full = AI_SCENES_DIR / filename

    full_prompt = f"{req.prompt}, {req.style_hint or 'warm detailed illustration, cinematic lighting, vertical 9:16 background scenery, empty scene without people'}"
    encoded = urllib.parse.quote(full_prompt)

    # 1. Attempt generation with Flux then Turbo
    success = False
    for model_name in ["flux", "turbo"]:
        try:
            url = f"https://image.pollinations.ai/prompt/{encoded}?width={w // 2}&height={h // 2}&model={model_name}&nologo=true&seed={random.randint(1, 999999)}"
            print(f"[AI Scene] Fetching scene using model={model_name}...")
            req_obj = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"})
            with urllib.request.urlopen(req_obj, timeout=25, context=ssl_ctx) as resp:
                data = resp.read()
                if len(data) > 2048:
                    file_full.write_bytes(data)
                    success = True
                    print(f"[AI Scene] Successfully generated with model={model_name} ({len(data)} bytes)")
                    break
        except Exception as ex:
            print(f"[AI Scene] Attempt with model={model_name} failed: {ex}")

    # 2. Resilient Fallback: If external API fails, generate a stylish artistic ambient scenery
    if not success:
        try:
            print("[AI Scene] External generation timed out; rendering atmospheric fallback gradient...")
            from PIL import Image, ImageDraw
            img = Image.new("RGB", (w // 2, h // 2), (24, 26, 34))
            draw = ImageDraw.Draw(img)
            for y in range(h // 2):
                ratio = y / float(h // 2)
                r = int(32 * (1 - ratio) + 12 * ratio)
                g = int(34 * (1 - ratio) + 14 * ratio)
                b = int(48 * (1 - ratio) + 18 * ratio)
                draw.line([(0, y), (w // 2, y)], fill=(r, g, b))
            img.save(file_full, format="JPEG", quality=90)
            success = True
        except Exception as fb_err:
            print(f"[AI Scene] Fallback image error: {fb_err}")
            traceback.print_exc()

    if not success:
        raise HTTPException(status_code=500, detail="AI scene generation could not be completed.")

    return {
        "status": "success",
        "filename": filename,
        "local_path": str(file_full),
        "stream_url": f"http://{HOST}:{PORT}/ai/scenes/{filename}"
    }


class GenerateScriptRequest(BaseModel):
    idea: str = Field(..., description="Topic, theme, or story idea")
    lang: str = Field("bn", description="Language code: bn, en, hi, etc.")
    scenes_count: int = Field(5, description="Number of scenes to generate")
    provider: Optional[str] = Field("local", description="local or antigravity")
    account: Optional[str] = Field(None, description="Optional Antigravity account profile")
    model: Optional[str] = Field(None, description="Optional model override")


@app.post("/ai/generate-script")
def generate_ai_script(req: GenerateScriptRequest):
    """
    Synthesizes a structured multi-scene video script from a prompt/idea.
    Uses headless Antigravity (`agy -p`) when provider='antigravity', or local synthesizer.
    """
    if (req.provider or "").lower() in ("antigravity", "agy", "antigravity (headless)"):
        try:
            from tools.agy_runner import run_agy_headless
            agy_prompt = (
                f"Generate a {req.scenes_count}-scene short video script in language '{req.lang}' "
                f"about: {req.idea}\n\n"
                "Return ONLY valid JSON (no markdown fences) with this exact shape:\n"
                '{"title": "...", "cues": [{"title": "...", "text": "...", "environment": "living_room|office|street|bedroom_night|cafe_chai", "duration": 4.0}]}'
            )
            res = run_agy_headless(prompt=agy_prompt, account=req.account, model=req.model, timeout_sec=60)
            raw_txt = str(res.get("response") or "").strip()
            m = re.search(r'\{[\s\S]*\}', raw_txt)
            if m:
                parsed = json.loads(m.group(0))
                raw_list = parsed.get("cues") or []
                if raw_list:
                    cues = []
                    cur_t = 0.0
                    for i, item in enumerate(raw_list[:req.scenes_count]):
                        dur = max(2.0, min(8.0, float(item.get("duration") or 4.0)))
                        cues.append({
                            "start": round(cur_t, 2),
                            "end": round(cur_t + dur, 2),
                            "title": item.get("title") or f"Scene {i + 1}",
                            "text": item.get("text") or "",
                            "environment": item.get("environment") or "living_room",
                        })
                        cur_t = round(cur_t + dur, 2)
                    return {
                        "status": "success",
                        "provider": "antigravity",
                        "account": res.get("account"),
                        "title": parsed.get("title") or req.idea[:35],
                        "lang": req.lang,
                        "total_duration": round(cur_t, 2),
                        "cues": cues,
                    }
        except Exception as agy_err:
            print(f"[AI Script] Headless agy fallback ({agy_err})")
    idea_lower = req.idea.lower()
    lang = req.lang.lower()

    # Pre-crafted rich scripts based on topic match
    if "1%" in idea_lower or "সঞ্চয়" in idea_lower or "finance" in idea_lower or "টাকা" in idea_lower or "saving" in idea_lower:
        if "bn" in lang:
            title = "The 1% Rule (আর্থিক অভ্যাস)"
            raw_cues = [
                ("ছোট অভ্যাস", "জানো, এই ছোট্ট অভ্যাসটাই এক বছরে তোমার ৩৬,৫০০ টাকা শেষ করে দিতে পারে।", "living_room", 3.8),
                ("অপ্রয়োজনীয় খরচ", "প্রতিদিন হয়তো মাত্র ১০০ টাকা অপ্রয়োজনে খরচ করছো। ভেবে দেখো, মাত্র ১০০ টাকা!", "street", 4.0),
                ("সিদ্ধান্তের পার্থক্য", "অথচ তোমার বন্ধু প্রতিদিন এই একই ১০০ টাকা জমিয়ে রাখছে। টাকার পরিমাণ এক, কিন্তু সিদ্ধান্ত এক নয়।", "cafe_chai", 4.5),
                ("১% নিয়ম", "এটাই হলো দ্য ওয়ান পারসেন্ট রুল। ভবিষ্যৎ একদিনে তৈরি হয় না, তৈরি হয় প্রতিদিনের ছোট সিদ্ধান্তে।", "bank_counter", 4.2),
                ("উপসংহার", "ছোট সিদ্ধান্ত, বড় পরিবর্তন। আজ থেকেই তোমার আর্থিক ভবিষ্যৎ ঠিক করো।", "living_room", 3.8),
            ]
        elif "hi" in lang:
            title = "The 1% Rule (वित्तीय आदतें)"
            raw_cues = [
                ("छोटी आदत", "क्या आप जानते हैं, यह छोटी सी आदत एक साल में आपके ₹36,500 बचा सकती है।", "living_room", 3.8),
                ("फालतू खर्च", "हर दिन शायद आप सिर्फ ₹100 गैर-जरूरी चीजों में खर्च कर रहे हैं।", "street", 4.0),
                ("निर्णय का फर्क", "वहीं आपका दोस्त हर दिन यही ₹100 बचा रहा है। पैसा वही है, सोच अलग है।", "cafe_chai", 4.5),
                ("1% नियम", "यही है 1% रूल। आपकी वित्तीय सफलता एक दिन में नहीं, रोज के छोटे फैसलों से बनती है।", "bank_counter", 4.2),
                ("निष्कर्ष", "छोटे फैसले, बड़ा बदलाव। आज ही अपनी बचत शुरू करें।", "living_room", 3.8),
            ]
        else:
            title = "The 1% Money Rule"
            raw_cues = [
                ("Daily Habit", "Did you know this small habit can cost you over $3,650 every single year?", "living_room", 3.8),
                ("Impulse Spending", "You might only spend $10 a day on unnecessary snacks or coffee. It seems harmless.", "street", 4.0),
                ("The Divergence", "Meanwhile, your disciplined friend saves that exact same amount every day. Same money, different future.", "cafe_chai", 4.5),
                ("Compound Effect", "This is the 1% Rule. Wealth is built through tiny daily choices compounded over time.", "bank_counter", 4.2),
                ("Takeaway", "Small decisions lead to massive transformations. Start taking control today.", "living_room", 3.8),
            ]
    elif "নীরব" in idea_lower or "চুপ" in idea_lower or "silence" in idea_lower or "stoic" in idea_lower or "শান্ত" in idea_lower:
        if "bn" in lang:
            title = "চুপ থাকতে শেখো (নীরবতার শক্তি)"
            raw_cues = [
                ("চুপ থাকো", "চুপ থাকতে শেখো। কারণ সবাইকে সব কথা বুঝিয়ে বলার কোনো দরকার তোমার নেই।", "bedroom_night", 4.0),
                ("ভুল বোঝাবুঝি", "লোকে তোমাকে ভুল বুঝবেই, এমনকি তুমি যখন একদম ঠিক, তখনো মানুষ ভুল ব্যাখ্যা খুঁজবে।", "street", 4.2),
                ("নিজস্ব মাপকাঠি", "ওরা তোমার কথায় তোমাকে বিচার করে না, বিচার করে নিজেদের ভাবনার মাপকাঠিতে।", "office", 4.0),
                ("বোঝাতে যেও না", "যে তোমাকে সত্যিই বোঝে তাকে সাফাই দিতে হয় না, আর যে বুঝতে চায় না সে কোনোদিন বুঝবে না।", "living_room", 4.5),
                ("নীরবতাই শক্তি", "চুপ থাকা কোনো দুর্বলতা নয়, এই নীরবতাই তোমার সবচেয়ে বড় শক্তি।", "book_reveal", 4.0),
            ]
        else:
            title = "The Power of Silence"
            raw_cues = [
                ("Learn Silence", "Learn the art of staying silent. You do not owe an explanation to everyone.", "bedroom_night", 4.0),
                ("Misunderstood", "People will misunderstand you, even when your intentions are completely pure.", "street", 4.2),
                ("Projection", "They don't judge your words; they judge through the lens of their own insecurities.", "office", 4.0),
                ("No Defense", "Those who truly understand you need no defense. Those who don't, never will.", "living_room", 4.5),
                ("Inner Power", "Silence is never weakness; it is your ultimate source of calm and power.", "book_reveal", 4.0),
            ]
    elif "মেটামরফোসিস" in idea_lower or "কাফকা" in idea_lower or "kafka" in idea_lower or "story" in idea_lower or "গল্প" in idea_lower:
        if "bn" in lang:
            title = "কাফকার মেটামরফোসিস ও বাস্তব সমাজ"
            raw_cues = [
                ("কঠিন বাস্তবতা", "মা, দাদাকে বলো ঘরটা ছেড়ে দিতে। ওর তো এখন আর কোনো চাকরি বা কাজ নেই।", "bedroom_night", 4.2),
                ("ত্যাগ ও স্মৃতি", "কথাটা বলল সেই বোন, যার পড়ার খরচ চালাতে দাদা পাঁচ বছর রাতদিন ওভারটাইম করেছিল।", "office", 4.5),
                ("আয় ও কদর", "যতদিন আয় ছিল, মাছের সবচেয়ে বড় টুকরোটা পাতে পড়ত। আয় থামতেই ঘরের কোণে জায়গা হলো।", "kitchen", 4.5),
                ("কাফকার শিক্ষা", "১০০ বছর আগে ফ্রাঞ্জ কাফকা মেটামরফোসিস বইয়ে ঠিক এই নিষ্ঠুর সত্যটাই লিখে গেছেন।", "book_reveal", 4.5),
                ("মানুষ হয়ে বাঁচো", "যে পরিবারে শুধু রোজগারের কদর, সেখানে তুমি শুধু একটা এটিএম মেশিন। মানুষ হয়ে বাঁচতে শেখো।", "living_room", 4.5),
            ]
        else:
            title = "Kafka's Metamorphosis Lesson"
            raw_cues = [
                ("Harsh Reality", "The moment the family breadwinner loses his job, the respect slowly starts slipping away.", "bedroom_night", 4.2),
                ("Forgotten Sacrifice", "They forget the countless late nights he worked just to put food on the table.", "office", 4.5),
                ("Conditional Love", "When the money was coming in, he was celebrated. When it stopped, he became a burden.", "kitchen", 4.5),
                ("Kafka's Truth", "Over a century ago, Franz Kafka wrote this exact painful human reality in The Metamorphosis.", "book_reveal", 4.5),
                ("Final Rule", "Never let yourself become just an ATM to the world. Value your human worth first.", "book_reveal", 4.5),
            ]
    else:
        # Dynamic generic synthesizer from the user's idea
        title = req.idea[:35].strip() or "New Story Project"
        words = req.idea.strip().split()
        if len(words) < 10:
            prompt_sentence = f"{req.idea}. It takes daily dedication and vision to make this reality."
        else:
            prompt_sentence = req.idea

        sentences = [s.strip() for s in re.split(r'[.!?।\n]+', prompt_sentence) if s.strip()]
        if len(sentences) < 3:
            sentences = [
                f"Every meaningful journey begins with a clear idea: {req.idea}.",
                "When you commit to taking action every single day, remarkable things happen.",
                "Obstacles will appear, but clarity of purpose keeps you moving forward.",
                "In the end, success is not accidental—it is the result of continuous effort.",
                "Take that first decisive step today."
            ]

        envs = ["living_room", "street", "office", "bedroom_night", "cafe_chai"]
        raw_cues = []
        for i, s in enumerate(sentences[:req.scenes_count]):
            raw_cues.append((f"Scene {i + 1}", s, envs[i % len(envs)], max(2.5, min(6.0, len(s.split()) * 0.45))))

    # Compute continuous start/end timeline
    cues = []
    current_t = 0.0
    for idx, (c_title, c_text, env, dur) in enumerate(raw_cues):
        start_t = round(current_t, 2)
        end_t = round(current_t + dur, 2)
        cues.append({
            "start": start_t,
            "end": end_t,
            "title": c_title,
            "text": c_text,
            "environment": env
        })
        current_t = end_t

    return {
        "status": "success",
        "title": title,
        "lang": lang,
        "total_duration": round(current_t, 2),
        "cues": cues
    }


class MotionMdRequest(BaseModel):
    project_name: str = "Untitled Project"
    cues: List[Dict[str, Any]]
    aspect: str = "9:16"
    style: str = "gsap"
    fps: int = 30
    audio_path: Optional[str] = None


@app.post("/ai/motion-md")
def build_motion_md(req: MotionMdRequest):
    """Generate a Motion.md shot-by-shot breakdown for any project."""
    from tools.motion_md import generate_motion_md
    md = generate_motion_md(
        project_name=req.project_name,
        cues=req.cues,
        aspect=req.aspect,
        style=req.style,
        fps=req.fps,
        audio_path=req.audio_path,
    )
    return {"status": "success", "motion_md": md}


class AgyAccountActionRequest(BaseModel):
    action: str = Field(..., description="add | switch | delete | login")
    name: str = Field("default", description="Account profile name")


class AgyRunRequest(BaseModel):
    prompt: str = Field(..., description="Prompt to execute via headless agy -p")
    account: Optional[str] = Field(None, description="Account profile name")
    model: Optional[str] = Field(None, description="Optional model override")
    timeout_sec: int = Field(90, description="Execution timeout in seconds")


@app.get("/ai/agy/accounts")
def get_agy_accounts():
    """List Antigravity CLI availability and configured account profiles."""
    from tools.agy_runner import list_accounts
    return list_accounts()


@app.post("/ai/agy/accounts")
def post_agy_accounts(req: AgyAccountActionRequest):
    """Add, switch, delete, or launch interactive login for an Antigravity account profile."""
    from tools.agy_runner import manage_account
    try:
        return manage_account(req.action, req.name)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.post("/ai/agy/run")
def post_agy_run(req: AgyRunRequest):
    """Run a prompt headlessly through Antigravity CLI (`agy -p --output-format json`)."""
    from tools.agy_runner import run_agy_headless
    try:
        return run_agy_headless(
            prompt=req.prompt,
            account=req.account,
            model=req.model,
            timeout_sec=req.timeout_sec,
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    import uvicorn
    print(f"Starting VideoAI Python AI Sidecar on {HOST}:{PORT}...")
    uvicorn.run("main:app", host=HOST, port=PORT, reload=False, log_level="info")
