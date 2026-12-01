"""Bridge local TorqueTalk projects into the VideoAI studio."""

from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path
from urllib.parse import quote

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel

from config import WORKSPACE_DIR, HOST, PORT

router = APIRouter(prefix="/torque", tags=["TorqueTalk"])
TORQUE_ROOT = Path(os.environ.get("TORQUE_TALK_DIR", WORKSPACE_DIR.parent / "TorqueTalkHindi")).resolve()
PROJECTS_ROOT = TORQUE_ROOT / "projects"
FORMATS = {"comparison": "project.json", "spotlight": "spotlight.json"}


def project_file(slug: str, kind: str) -> Path:
    if kind not in FORMATS or not slug or slug != Path(slug).name:
        raise HTTPException(400, "Invalid TorqueTalk project")
    file = PROJECTS_ROOT / slug / FORMATS[kind]
    if not file.is_file() or file.resolve().parent != (PROJECTS_ROOT / slug).resolve():
        raise HTTPException(404, "TorqueTalk project not found")
    return file


def beat_rows(data: dict, kind: str):
    if kind == "spotlight":
        return [(f"beat:{i}", beat, "voiceover", beat.get("topHeadline") or beat.get("id") or f"Scene {i + 1}") for i, beat in enumerate(data.get("beats", []))]
    rows = [(f"intro:{i}", beat, "voiceover", beat.get("id", f"Intro {i + 1}").title()) for i, beat in enumerate(data.get("introBeats", []))]
    rows += [(f"feature:{i}", feature, "voiceover", feature.get("title") or f"Feature {i + 1}") for i, feature in enumerate(data.get("features", []))]
    outro = data.get("outro", {})
    rows += [("outro:verdict", outro, "verdictVoiceover", "Verdict"), ("outro:cta", outro, "ctaVoiceover", "Call to action")]
    return rows


def duration_of(row: tuple, kind: str) -> float:
    key, obj, _, _ = row
    if kind == "comparison" and key == "outro:verdict":
        return float(obj.get("verdictDurationSec") or 5)
    if kind == "comparison" and key == "outro:cta":
        return float(obj.get("ctaDurationSec") or 5)
    return float(obj.get("durationSec") or 5)


def video_url(slug: str) -> str:
    return f"http://{HOST}:{PORT}/torque/media/{quote(slug)}/{quote(slug)}.mp4"


def to_studio_project(slug: str, kind: str, data: dict) -> dict:
    current = 0.0
    cues = []
    for row in beat_rows(data, kind):
        key, obj, field, title = row
        end = round(current + duration_of(row, kind), 2)
        cues.append({"start": round(current, 2), "end": end, "text": obj.get(field, ""), "title": title, "torqueKey": key})
        current = end
    name = (f"{data.get('vehicleA', {}).get('model', 'Vehicle A')} vs {data.get('vehicleB', {}).get('model', 'Vehicle B')}" if kind == "comparison" else f"{data.get('brand', '')} {data.get('model', slug)}").strip()
    video = PROJECTS_ROOT / slug / f"{slug}.mp4"
    image = data.get("heroImage") if kind == "spotlight" else (data.get("introBeats") or [{}])[0].get("imageA")
    thumbnail = f"http://{HOST}:{PORT}/torque/media/{quote(slug)}/{quote(image, safe='/')}" if image and (PROJECTS_ROOT / slug / image).is_file() else None
    return {"id": f"torque:{kind}:{slug}", "name": name, "lang": "hi", "aspect": "9:16", "style": "torque", "provider": "edge-tts", "voice": "hi-IN-MadhurNeural", "cues": cues, "duration": current, "torqueSource": {"slug": slug, "kind": kind}, "thumbnailUrl": thumbnail, "lastRenderUrl": f"{video_url(slug)}?v={int(video.stat().st_mtime)}" if video.is_file() else None, "lastRenderFilename": video.name if video.is_file() else None}


@router.get("/projects")
def list_projects():
    if not PROJECTS_ROOT.is_dir():
        return {"projects": []}
    projects = []
    for directory in sorted(PROJECTS_ROOT.iterdir()):
        if not directory.is_dir():
            continue
        for kind, filename in FORMATS.items():
            file = directory / filename
            if file.is_file():
                try:
                    projects.append(to_studio_project(directory.name, kind, json.loads(file.read_text())))
                except (ValueError, KeyError, TypeError):
                    pass
    return {"projects": projects}


@router.get("/media/{slug}/{filename:path}")
def media(slug: str, filename: str):
    if slug != Path(slug).name:
        raise HTTPException(400, "Invalid media path")
    directory = (PROJECTS_ROOT / slug).resolve()
    file = (directory / filename).resolve()
    if not file.is_relative_to(directory) or (filename != f"{slug}.mp4" and not (filename.startswith("assets/") and file.suffix.lower() in {".jpg", ".jpeg", ".png", ".webp"})):
        raise HTTPException(400, "Invalid media path")
    if not file.is_file():
        raise HTTPException(404, "Video not found")
    return FileResponse(file, media_type="video/mp4" if file.suffix == ".mp4" else None, content_disposition_type="inline")


class RenderRequest(BaseModel):
    slug: str
    kind: str
    cues: list[dict]
    provider: str = "edge-tts"
    voice: str | None = None
    force_voice: bool = False


class CreateComparisonRequest(BaseModel):
    category: str
    vehicle_a: str
    vehicle_b: str
    budget: str


@router.post("/create-comparison")
def create_comparison(req: CreateComparisonRequest):
    if req.category not in {"car", "bike"}:
        raise HTTPException(400, "Choose car or bike")
    a, b, budget = req.vehicle_a.strip(), req.vehicle_b.strip(), req.budget.strip()
    if not a or not b or not budget or len(a) > 80 or len(b) > 80 or len(budget) > 40:
        raise HTTPException(400, "Enter two vehicle names and a budget")
    import re
    slug = re.sub(r"(^-|-$)", "", re.sub(r"[^a-z0-9]+", "-", f"{a}-vs-{b}".lower()))
    if not slug:
        raise HTTPException(400, "Use vehicle names with letters or numbers")
    if (PROJECTS_ROOT / slug).exists():
        raise HTTPException(409, "A TorqueTalk project with these vehicles already exists")
    try:
        subprocess.run(["npm", "run", "cli", "--", "init", "--category", req.category, "--vehicle-a", a, "--vehicle-b", b, "--budget", budget], cwd=TORQUE_ROOT, check=True, capture_output=True, text=True, timeout=120)
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired, FileNotFoundError) as exc:
        detail = (exc.stderr or exc.stdout or str(exc))[-1800:] if isinstance(exc, subprocess.CalledProcessError) else str(exc)
        raise HTTPException(500, f"Could not create TorqueTalk project: {detail}")
    file = project_file(slug, "comparison")
    return {"project": to_studio_project(slug, "comparison", json.loads(file.read_text()))}


@router.post("/render")
def render(req: RenderRequest):
    file = project_file(req.slug, req.kind)
    data = json.loads(file.read_text())
    rows = beat_rows(data, req.kind)
    if len(req.cues) != len(rows) or [cue.get("torqueKey") for cue in req.cues] != [row[0] for row in rows]:
        raise HTTPException(400, "TorqueTalk scene structure changed. Reopen the project before rendering.")
    changed = False
    for cue, (_, obj, field, _) in zip(req.cues, rows):
        new_text = str(cue.get("text", "")).strip()
        if not new_text:
            raise HTTPException(400, "Voiceover text cannot be empty")
        if new_text != obj.get(field):
            obj[field] = new_text
            changed = True
    if (changed or req.force_voice) and req.provider not in {"edge-tts", "sarvam", "elevenlabs"}:
        raise HTTPException(400, "TorqueTalk voice generation supports Edge TTS, Sarvam, and ElevenLabs")
    if changed:
        file.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    command = "render" if req.kind == "comparison" else "spotlight-render"
    voice_command = "voice" if req.kind == "comparison" else "spotlight-voice"
    needs_voice = changed or req.force_voice or any(not (file.parent / (row[1].get("audioPath") or "missing-audio")).is_file() for row in rows if row[0] not in {"outro:verdict", "outro:cta"})
    try:
        if needs_voice:
            args = ["npm", "run", "cli", "--", voice_command, req.slug, "--provider", req.provider]
            if req.voice:
                args.extend(["--voice", req.voice])
            subprocess.run(args, cwd=TORQUE_ROOT, check=True, capture_output=True, text=True, timeout=900)
        subprocess.run(["npm", "run", "cli", "--", command, req.slug], cwd=TORQUE_ROOT, check=True, capture_output=True, text=True, timeout=1800)
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired, FileNotFoundError) as exc:
        detail = (exc.stderr or exc.stdout or str(exc))[-1800:] if isinstance(exc, subprocess.CalledProcessError) else str(exc)
        raise HTTPException(500, f"TorqueTalk render failed: {detail}")
    video = file.parent / f"{req.slug}.mp4"
    if not video.is_file():
        raise HTTPException(500, "TorqueTalk did not produce an MP4")
    return {"stream_url": f"{video_url(req.slug)}?v={int(video.stat().st_mtime)}", "filename": video.name, "filesize_mb": round(video.stat().st_size / 1048576, 2)}
