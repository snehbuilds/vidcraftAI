"""
Per-Project Antigravity (`agy`) Scene Builder
===========================================
Creates an isolated `projects/<id>/scene/` workspace with:
  - `assets/gsap.min.js`
  - `data/captions.json`
  - `motion.md`
  - `index.html` (authored/customized by headless `agy`, with baseline fallback)
"""

import json
import os
import re
import shutil
import subprocess
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

from tools.motion_md import generate_motion_md

PROJECT_ROOT = Path(__file__).resolve().parents[3]
BASE_GSAP_TEMPLATE = PROJECT_ROOT / "templates" / "gsap-html"
PROJECTS_DIR = PROJECT_ROOT / "projects"
CAPTURE_SCRIPT = PROJECT_ROOT / "tools" / "capture_universal.mjs"
TORQUE_PROJECTS_ROOT = Path(os.environ.get("TORQUE_TALK_DIR", PROJECT_ROOT.parent / "TorqueTalkHindi")) / "projects"


def _find_matching_assets(entity: str, assets_dir: Path, prefix: str) -> List[str]:
    """Find matching vehicle images from TorqueTalkHindi project assets and copy to scene/assets."""
    if not TORQUE_PROJECTS_ROOT.is_dir():
        return []
    tokens = [t.lower() for t in re.split(r"[^a-zA-Z0-9]+", entity) if len(t) >= 4 and t.lower() not in ("maruti", "suzuki", "honda", "royal", "hyundai", "tata", "mahindra")]
    if not tokens:
        tokens = [t.lower() for t in re.split(r"[^a-zA-Z0-9]+", entity) if len(t) >= 3]
    found: List[Path] = []
    for proj in TORQUE_PROJECTS_ROOT.iterdir():
        ad = proj / "assets"
        if not ad.is_dir():
            continue
        for img in sorted(ad.iterdir()):
            if img.suffix.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
                continue
            stem = img.stem.lower()
            if any(tok in stem for tok in tokens):
                found.append(img)
    copied: List[str] = []
    for idx, src in enumerate(found[:4]):
        dest_name = f"{prefix}_{idx}{src.suffix.lower()}"
        shutil.copy2(src, assets_dir / dest_name)
        copied.append(f"assets/{dest_name}")
    return copied


def _detect_comparison(project_name: str, cues: List[Dict[str, Any]], assets_dir: Path) -> Optional[Dict[str, Any]]:
    """Detect A vs B comparison videos and enrich with split-screen metadata & vehicle photos."""
    haystack = " | ".join([project_name or ""] + [str(c.get("title") or "") + " " + str(c.get("text") or "") for c in cues[:6]])
    m = re.search(r"([A-Za-z0-9][A-Za-z0-9\s\-\+]{1,28}?)\s+(?:vs\.?|versus|बनाम)\s+([A-Za-z0-9][A-Za-z0-9\s\-\+]{1,28}?)(?:[?!.,|\n]|$)", haystack, re.IGNORECASE)
    if not m:
        m = re.search(r"(?:नई|new)?\s*([A-Za-z0-9][A-Za-z0-9\s\-]{2,24}?)\s+(?:लूँ या|या)\s+(?:भरोसेमंद)?\s*([A-Za-z0-9][A-Za-z0-9\s\-]{2,24}?)(?:[?!.,|\n]|$)", haystack, re.IGNORECASE)
    if not m:
        return None

    entity_a = re.sub(r"\s+", " ", m.group(1)).strip(" -–—:?!.")
    entity_b = re.sub(r"\s+", " ", m.group(2)).strip(" -–—:?!.")
    if len(entity_a) < 2 or len(entity_b) < 2:
        return None

    budget_badge = ""
    bm = re.search(r"(₹\s*\d+(?:\.\d+)?\s*(?:lakh|crore|k)?)", haystack, re.IGNORECASE)
    if bm:
        budget_badge = bm.group(1).upper()
    else:
        bm_hi = re.search(r"(\d+)\s*लाख", haystack)
        if bm_hi:
            budget_badge = f"₹{bm_hi.group(1)} LAKH"
        elif "बीस लाख" in haystack:
            budget_badge = "₹20 LAKH"

    imgs_a = _find_matching_assets(entity_a, assets_dir, "veh_a")
    imgs_b = _find_matching_assets(entity_b, assets_dir, "veh_b")

    return {
        "entityA": entity_a.upper(),
        "entityB": entity_b.upper(),
        "budgetBadge": budget_badge or "COMPARISON",
        "imagesA": imgs_a,
        "imagesB": imgs_b,
    }


def _safe_id(project_id: Optional[str], project_name: str) -> str:
    raw = project_id or project_name or "untitled"
    cleaned = re.sub(r"[^a-zA-Z0-9_-]", "_", raw).strip("_")
    return cleaned[:64] or "untitled"


def prepare_project_scene(
    project_id: Optional[str],
    project_name: str,
    cues: List[Dict[str, Any]],
    total_dur: float,
    aspect: str = "9:16",
    style: str = "gsap",
    fps: int = 30,
    audio_file: Optional[str] = None,
    page_name: Optional[str] = None,
    series_tracker: Optional[str] = None,
    use_agy: bool = False,
    agy_account: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Prepares `projects/<safe_id>/scene/` and optionally invokes headless `agy`
    to customize `index.html` from `motion.md` + `data/captions.json`.
    """
    safe = _safe_id(project_id, project_name)
    scene_dir = PROJECTS_DIR / safe / "scene"
    assets_dir = scene_dir / "assets"
    data_dir = scene_dir / "data"
    assets_dir.mkdir(parents=True, exist_ok=True)
    data_dir.mkdir(parents=True, exist_ok=True)

    # 1. Copy GSAP runtime offline
    gsap_src = BASE_GSAP_TEMPLATE / "assets" / "gsap.min.js"
    if gsap_src.exists():
        shutil.copy2(gsap_src, assets_dir / "gsap.min.js")

    # 2. Write data/captions.json
    comparison_meta = _detect_comparison(project_name, cues, assets_dir)
    captions_payload = {
        "duration": round(total_dur, 2),
        "aspect": aspect,
        "style": style.lower(),
        "brand": (page_name if page_name is not None else project_name) or "",
        "seriesTracker": series_tracker or "",
        "comparison": comparison_meta,
        "captions": [
            {
                "id": idx + 1,
                "start": round(float(c.get("start", 0.0)), 3),
                "end": round(float(c.get("end", 0.0)), 3),
                "title": c.get("title", f"Scene {idx + 1}"),
                "text": c.get("text", ""),
                "speaker": c.get("speaker"),
                "environment": c.get("environment"),
                "ai_bg": c.get("ai_bg"),
            }
            for idx, c in enumerate(cues)
        ],
    }
    (data_dir / "captions.json").write_text(
        json.dumps(captions_payload, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )

    if audio_file and Path(audio_file).exists():
        try:
            shutil.copy2(audio_file, data_dir / "mix.wav")
        except Exception:
            pass

    # 3. Generate motion.md
    motion_md_text = generate_motion_md(
        project_name=project_name,
        cues=cues,
        aspect=aspect,
        style=style,
        fps=fps,
        audio_path=audio_file,
    )
    (scene_dir / "motion.md").write_text(motion_md_text, encoding="utf-8")

    # 4. Ensure baseline index.html exists
    base_html = BASE_GSAP_TEMPLATE / "index.html"
    target_html = scene_dir / "index.html"
    shutil.copy2(base_html, target_html)
    baseline_content = target_html.read_text(encoding="utf-8")

    agy_status = "skipped"
    agy_message = ""

    # 5. Optionally invoke headless Antigravity (`agy`) to tailor index.html visuals to the script/motion.md
    # Skip agy for auto-matched split-screen comparison projects so we don't stall at 5% or overwrite the layout.
    if use_agy and not comparison_meta:
        try:
            from tools.agy_runner import run_agy_headless

            prompt = (
                f"You are editing ONLY the file `index.html` in the current directory (`{scene_dir}`).\n"
                "Read `motion.md` and `data/captions.json` in this directory.\n"
                "Enhance `index.html` visually to match the topic, language, speakers, and mood in `motion.md` "
                "(custom color palette, SVG/CSS motion graphics, background atmosphere, speaker styling, and GSAP choreography).\n"
                "CRITICAL CONTRACT (do not break):\n"
                "1. Keep `<script src=\"assets/gsap.min.js\"></script>`.\n"
                "2. Keep `window.OP = { ready: false, mode: 'dom' }` and set `OP.ready = true` once loaded.\n"
                "3. Implement `OP.duration()`, `OP.dimensions()`, `OP.shots()`, and deterministic `OP.seek(t)` using paused GSAP timeline(s).\n"
                "4. Render `data/captions.json` captions cleanly in sync with `t`.\n"
                "Edit `index.html` directly and reply with `SCENE_READY`."
            )
            res = run_agy_headless(
                prompt=prompt,
                account=agy_account,
                cwd=str(scene_dir),
                timeout_sec=45,
                auto_approve=True,
            )

            # Validate edited HTML still satisfies window.OP contract
            edited = target_html.read_text(encoding="utf-8") if target_html.exists() else ""
            if "window.OP" not in edited or "OP.seek" not in edited or "OP.ready" not in edited:
                raise ValueError("Antigravity edit removed required window.OP contract; reverting to baseline.")

            if CAPTURE_SCRIPT.exists():
                chk = subprocess.run(
                    ["node", str(CAPTURE_SCRIPT), "check", "--dir", str(scene_dir)],
                    capture_output=True,
                    text=True,
                    timeout=25,
                )
                if chk.returncode != 0:
                    raise ValueError(f"Template check failed: {chk.stderr[:200]}")

            agy_status = "customized"
            agy_message = f"Customized via agy ({res.get('account', 'default')})"
        except Exception as err:
            print(f"[AgySceneBuilder] Falling back to baseline GSAP template: {err}")
            target_html.write_text(baseline_content, encoding="utf-8")
            agy_status = "fallback"
            agy_message = str(err)

    return {
        "scene_dir": str(scene_dir),
        "motion_md_path": str(scene_dir / "motion.md"),
        "index_html_path": str(target_html),
        "agy_status": agy_status,
        "agy_message": agy_message,
    }
