"""
Motion.md Shot Breakdown Generator
==================================
Generates OpenMotion-compatible `motion.md` shot-by-shot specifications
for any VideoAI project (cues, camera moves, transitions, speakers, audio).
"""

from pathlib import Path
from typing import List, Dict, Any, Optional


def generate_motion_md(
    project_name: str,
    cues: List[Dict[str, Any]],
    aspect: str = "9:16",
    style: str = "gsap",
    fps: int = 30,
    audio_path: Optional[str] = None,
) -> str:
    """Build a structured Motion.md document from project cues."""
    total_dur = round(max((float(c.get("end", 0)) for c in cues), default=0.0), 2)
    dims = (
        "1920x1080" if aspect == "16:9"
        else "1080x1080" if aspect == "1:1"
        else "1080x1920"
    )

    lines = [
        f"# {project_name or 'Untitled Project'} — Motion.md",
        "",
        "## Composition Spec",
        f"- **Aspect**: `{aspect}` (`{dims}` @ `{fps}fps`)",
        f"- **Engine Style**: `{style}`",
        f"- **Total Duration**: `{total_dur}s`",
        f"- **Shots**: `{len(cues)}`",
    ]
    if audio_path:
        lines.append(f"- **Master Audio**: `{Path(audio_path).name}`")

    lines.extend(["", "## Shot Breakdown", ""])

    for idx, cue in enumerate(cues, start=1):
        start = round(float(cue.get("start", 0.0)), 2)
        end = round(float(cue.get("end", start + 3.0)), 2)
        dur = round(max(0.1, end - start), 2)
        title = (cue.get("title") or f"Scene {idx}").strip()
        text = (cue.get("text") or "").strip()
        speaker = cue.get("speaker") or "narrator"
        voice = cue.get("voice") or "default"
        env = cue.get("environment") or "auto"
        ai_bg = cue.get("ai_bg")

        lines.extend([
            f"### Shot {idx:02d} — {title} (`{start}s` → `{end}s`, `{dur}s`)",
            f"- **Speaker / Voice**: `{speaker}` (`{voice}`)",
            f"- **Environment**: `{env}`" + (f" · AI plate: `{ai_bg}`" if ai_bg else ""),
            "- **Motion**: Card spring-in (`y: 46 -> 0`, `scale: 0.95 -> 1.0`), staggered title/copy reveal"
            + (", Ken Burns slow push (`1.00 -> 1.07`)" if ai_bg else ""),
            f"- **Narration / Copy**: \"{text}\"",
            "",
        ])

    return "\n".join(lines)
