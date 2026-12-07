import os
import re
import sys
import math
import shutil
import tempfile
import uuid
import platform
from collections import deque
import subprocess
from pathlib import Path
from typing import List, Dict, Any, Optional
from PIL import Image, ImageDraw, ImageFont

from tools.cartoon import CartoonRender, TEMPLATE as CARTOON_TEMPLATE, prepare_cartoon

# Add Stickman-Studio to sys.path if available
STICKMAN_SRC = Path(__file__).resolve().parents[3] / "Stickman-Studio" / "src"
if STICKMAN_SRC.exists() and str(STICKMAN_SRC) not in sys.path:
    sys.path.insert(0, str(STICKMAN_SRC))

try:
    from animation.stickman import StickmanRenderer
    HAS_STICKMAN = True
except Exception as e:
    print(f"[VideoAI Exporter] Note: StickmanRenderer not available ({e})")
    HAS_STICKMAN = False

# Style themes (accent color, bg color, icon, name)
STYLE_THEMES = {
    "tech": {"accent": (183, 160, 250), "bg_start": (15, 18, 26), "bg_end": (8, 9, 14), "icon": "⚡", "name": "Tech Explainer", "laser": (183, 160, 250)},
    "stick": {"accent": (255, 107, 53), "bg_start": (24, 26, 32), "bg_end": (14, 15, 18), "icon": "✳", "name": "Stickman Story", "laser": (255, 107, 53)},
    "folk": {"accent": (230, 166, 109), "bg_start": (28, 22, 18), "bg_end": (12, 10, 8), "icon": "🎭", "name": "Bangla Folk", "laser": (230, 166, 109)},
    "noir": {"accent": (240, 120, 140), "bg_start": (22, 16, 20), "bg_end": (10, 8, 10), "icon": "◉", "name": "Night File", "laser": (240, 120, 140)},
    "paper": {"accent": (210, 190, 150), "bg_start": (25, 23, 20), "bg_end": (14, 12, 10), "icon": "✦", "name": "Paper Atlas", "laser": (210, 190, 150)},
    "motion": {"accent": (190, 160, 255), "bg_start": (24, 18, 36), "bg_end": (10, 8, 16), "icon": "✺", "name": "Creator Motion", "laser": (190, 160, 255)},
    "clean": {"accent": (156, 173, 159), "bg_start": (18, 24, 20), "bg_end": (8, 12, 10), "icon": "◈", "name": "Clean Tech", "laser": (156, 173, 159)},
    "deep": {"accent": (100, 210, 220), "bg_start": (12, 24, 28), "bg_end": (6, 12, 14), "icon": "◎", "name": "Deep Dive 3D", "laser": (100, 210, 220)},
    "automotive": {"accent": (255, 193, 7), "bg_start": (18, 18, 18), "bg_end": (4, 4, 4), "icon": "", "name": "Automotive Reel", "laser": (232, 30, 50)},
    "default": {"accent": (183, 160, 250), "bg_start": (18, 16, 26), "bg_end": (9, 9, 11), "icon": "✦", "name": "VidCraft Story", "laser": (183, 160, 250)}
}

_FONT_CACHE = {}
_BG_IMAGE_CACHE = {}


def _ffmpeg_has_encoder(name: str) -> bool:
    """Return whether the installed FFmpeg exposes a requested video encoder."""
    try:
        probe = subprocess.run(
            ["ffmpeg", "-hide_banner", "-encoders"],
            capture_output=True,
            text=True,
            timeout=8,
            check=False,
        )
        return probe.returncode == 0 and re.search(rf"\b{re.escape(name)}\b", probe.stdout) is not None
    except (OSError, subprocess.SubprocessError):
        return False


def _video_encoder_args() -> List[str]:
    """Choose Apple hardware encoding when available, otherwise portable H.264."""
    if platform.system() == "Darwin" and _ffmpeg_has_encoder("h264_videotoolbox"):
        return ["-c:v", "h264_videotoolbox", "-b:v", "8M", "-pix_fmt", "yuv420p"]
    if _ffmpeg_has_encoder("libx264"):
        return ["-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p"]
    raise RuntimeError("FFmpeg has no usable H.264 encoder. Install FFmpeg with h264_videotoolbox or libx264 support.")

def get_bg_image(bg_path: str, target_w: int, target_h: int) -> Optional[Image.Image]:
    """Load, cache and resize background plate."""
    if not bg_path or not os.path.exists(bg_path):
        return None
    cache_key = (bg_path, target_w, target_h)
    if cache_key in _BG_IMAGE_CACHE:
        return _BG_IMAGE_CACHE[cache_key]
    try:
        raw = Image.open(bg_path).convert("RGBA")
        resized = raw.resize((target_w, target_h), Image.Resampling.LANCZOS)
        _BG_IMAGE_CACHE[cache_key] = resized
        return resized
    except Exception as e:
        print(f"[Video Exporter] Warning: Failed to load background {bg_path}: {e}")
        return None

def get_font(size: int, is_bold: bool = False):
    """Load appropriate system font for Bengali, Hindi, or Latin text with caching."""
    key = (size, is_bold)
    if key in _FONT_CACHE:
        return _FONT_CACHE[key]

    candidate_paths = [
        "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf",
        "/usr/share/fonts/truetype/noto/NotoSansDevanagari-Bold.ttf",
        "/usr/share/fonts/truetype/noto/NotoSansBengali-Regular.ttf",
        "/usr/share/fonts/truetype/noto/NotoSansBengali-Bold.ttf",
        "/System/Library/Fonts/KohinoorBangla.ttc",
        "/System/Library/Fonts/Supplemental/Bangla Sangam MN.ttc",
        "/System/Library/Fonts/Kohinoor.ttc",
        "/System/Library/Fonts/Supplemental/Arial.ttf",
        "/System/Library/Fonts/Helvetica.ttc",
    ]
    for p in candidate_paths:
        if os.path.exists(p):
            try:
                f = ImageFont.truetype(p, size)
                _FONT_CACHE[key] = f
                return f
            except Exception:
                continue
    f = ImageFont.load_default()
    _FONT_CACHE[key] = f
    return f

def get_latin_font(size: int, is_bold: bool = False):
    """Font for Latin/number overlays; Devanagari fonts can box Latin glyphs on Linux."""
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if is_bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/System/Library/Fonts/Supplemental/Arial Bold.ttf" if is_bold else "/System/Library/Fonts/Supplemental/Arial.ttf",
    ]
    for path in candidates:
        if os.path.exists(path):
            try:
                return ImageFont.truetype(path, size)
            except Exception:
                pass
    return get_font(size, is_bold)

def wrap_text(text: str, font: ImageFont.ImageFont, max_width: int, draw: ImageDraw.ImageDraw) -> List[str]:
    """Wrap words to fit inside max_width."""
    words = text.split()
    if not words:
        return []
    lines = []
    current_line = []
    for word in words:
        test_line = " ".join(current_line + [word])
        bbox = draw.textbbox((0, 0), test_line, font=font)
        w = bbox[2] - bbox[0]
        if w <= max_width:
            current_line.append(word)
        else:
            if current_line:
                lines.append(" ".join(current_line))
                current_line = [word]
            else:
                lines.append(word)
    if current_line:
        lines.append(" ".join(current_line))
    return lines

def ease_out_back(x: float) -> float:
    c1 = 1.70158
    c3 = c1 + 1.0
    return 1.0 + c3 * math.pow(x - 1.0, 3) + c1 * math.pow(x - 1.0, 2)

def render_dynamic_frame(
    t: float,
    cue: Dict[str, Any],
    scene_idx: int,
    total_scenes: int,
    width: int,
    height: int,
    style_key: str,
    project_name: str,
    stickman_renderer: Optional[Any] = None
) -> Image.Image:
    """
    Renders an animated video frame at timestamp `t` (seconds).
    Includes dynamic camera ease, scanning laser, kinetic text cards, and animated stickman if style=='stick'.
    """
    theme = STYLE_THEMES.get(style_key.lower(), STYLE_THEMES["default"])
    accent = theme["accent"]
    bg_start = theme["bg_start"]
    bg_end = theme["bg_end"]
    laser_color = theme.get("laser", accent)

    scene_start = cue.get("start", 0.0)
    scene_end = cue.get("end", scene_start + 4.0)
    scene_dur = max(0.1, scene_end - scene_start)
    scene_t = max(0.0, min(scene_dur, t - scene_start))
    scene_progress = scene_t / scene_dur

    # Create base RGBA canvas
    img = Image.new("RGBA", (width, height), (*bg_end, 255))
    draw = ImageDraw.Draw(img)

    # 1. Background (AI Scenic Plate or Procedural Gradient)
    ai_bg_path = cue.get("ai_bg") or cue.get("bg_image") or ""
    bg_plate = get_bg_image(ai_bg_path, width, height) if ai_bg_path else None

    if bg_plate:
        # Ken Burns subtle push-in
        zoom = 1.0 + 0.04 * scene_progress
        zw, zh = int(width * zoom), int(height * zoom)
        zoomed = bg_plate.resize((zw, zh), Image.Resampling.BILINEAR)
        crop_x = (zw - width) // 2
        crop_y = (zh - height) // 2
        cropped = zoomed.crop((crop_x, crop_y, crop_x + width, crop_y + height))
        img.paste(cropped, (0, 0))

        # Bottom legibility gradient
        grad_overlay = Image.new("RGBA", (width, height), (0, 0, 0, 0))
        gdraw = ImageDraw.Draw(grad_overlay)
        g_start = int(height * 0.45)
        for gy in range(g_start, height, 4):
            alpha = int(220 * ((gy - g_start) / float(height - g_start)))
            gdraw.rectangle([(0, gy), (width, gy + 3)], fill=(12, 10, 16, alpha))
        img = Image.alpha_composite(img, grad_overlay)
        draw = ImageDraw.Draw(img)
    else:
        # Subtle animated gradient background
        pulse = 0.05 * math.sin(t * 2.5)
        for y in range(0, height, 4):
            ratio = min(1.0, max(0.0, (y / float(height)) + pulse))
            r = int(bg_start[0] * (1.0 - ratio) + bg_end[0] * ratio)
            g = int(bg_start[1] * (1.0 - ratio) + bg_end[1] * ratio)
            b = int(bg_start[2] * (1.0 - ratio) + bg_end[2] * ratio)
            draw.rectangle([(0, y), (width, y + 3)], fill=(r, g, b, 255))

    # 2. Procedural guides are useful for abstract templates only. Never leak
    # them over real automotive plates: they read as debug overlays in exports.
    if not bg_plate:
        grid_spacing = int(width * 0.1)
        grid_alpha = int(18 + 8 * math.sin(t * 3.0))
        for gx in range(0, width, grid_spacing):
            draw.line([(gx, 0), (gx, height)], fill=(accent[0], accent[1], accent[2], grid_alpha), width=1)
        laser_y = int(height * ((t * 0.25) % 1.0))
        draw.line([(0, laser_y), (width, laser_y)], fill=(*laser_color, 80), width=3)
        draw.line([(0, laser_y), (width, laser_y)], fill=(255, 255, 255, 140), width=1)

    # 3. Top branding & Scene indicator
    font_badge = get_latin_font(max(22, int(width * 0.024)), is_bold=True)
    # Keep the badge font-safe across Linux/macOS (emoji glyphs render as boxes in PIL).
    badge_text = f"{project_name.upper()}  •  SCENE {scene_idx + 1}/{total_scenes}"
    draw.text((int(width * 0.08), int(height * 0.07)), badge_text, fill=(170, 170, 190, 240), font=font_badge)

    # Top accent divider
    draw.line(
        [(int(width * 0.08), int(height * 0.10)), (int(width * 0.92), int(height * 0.10))],
        fill=(55, 55, 70, 200),
        width=2
    )

    # Scene Title
    title = (cue.get("title") or f"Scene {scene_idx + 1}").strip()
    font_title = get_latin_font(max(34, int(width * 0.045)), is_bold=True)
    draw.text((int(width * 0.08), int(height * 0.12)), title, fill=(*accent, 255), font=font_title)

    # 4. Animated Content Rendering (Stickman or Kinetic Card)
    if style_key.lower() == "stick" and stickman_renderer:
        # --- STICKMAN STYLE ANIMATION ---
        ground_y = int(height * 0.76)
        draw.line([(0, ground_y), (width, ground_y)], fill=(70, 75, 95, 255), width=4)

        # Stickman movement: walks in, gestures, speaks
        stickman_poses = ["WALK_RIGHT", "POINT", "THINK", "STAND_BREATHE"]
        pose = stickman_poses[scene_idx % len(stickman_poses)]
        
        # Position walks from 25% across screen
        walk_offset = int(width * 0.15 * math.sin(scene_progress * math.pi))
        char_x = int(width * 0.40) + (walk_offset if pose == "WALK_RIGHT" else 0)
        
        speaking = (int(t * 12) % 4) < 2
        stickman_renderer.render_character_on_frame(
            base_img=img,
            cx=char_x,
            cy=ground_y,
            pose=pose,
            scale=max(1.4, width / 620.0),
            speaking=speaking,
            time_sec=t
        )

        # Speech bubble / Subtitle card
        card_w = int(width * 0.86)
        card_h = int(height * 0.22)
        card_x = int(width * 0.07)
        card_y = int(height * 0.20)
        draw.rounded_rectangle(
            [(card_x, card_y), (card_x + card_w, card_y + card_h)],
            radius=18,
            fill=(18, 20, 28, 230),
            outline=(*accent, 180),
            width=2
        )

        font_text = get_font(max(26, int(width * 0.038)), is_bold=False)
        text_lines = wrap_text(cue.get("text", ""), font_text, card_w - 40, draw)
        ty = card_y + 24
        for line in text_lines[:4]:
            draw.text((card_x + 24, ty), line, fill=(245, 245, 250, 255), font=font_text)
            ty += int(font_text.size * 1.4)

    elif bg_plate:
        # Image-led automotive captions: no boxed panel. Reveal words with a
        # small upward motion and highlight the currently spoken word.
        words = (cue.get("text") or "").split()
        if words:
            visible = min(len(words), max(1, int(scene_progress * (len(words) + 1))))
            shown = words[:visible]
            font_text = get_font(max(27, int(width * 0.036)), is_bold=True)
            max_w = int(width * 0.86)
            lines, current = [], []
            for word in shown:
                candidate = " ".join(current + [word])
                if draw.textbbox((0, 0), candidate, font=font_text)[2] <= max_w:
                    current.append(word)
                else:
                    lines.append(current); current = [word]
            if current: lines.append(current)
            base_y = int(height * 0.82)
            word_index = 0
            for line in lines[-3:]:
                line_text = " ".join(line)
                bbox = draw.textbbox((0, 0), line_text, font=font_text)
                x = (width - (bbox[2] - bbox[0])) // 2
                for word in line:
                    pop = 1.5 * math.sin((scene_progress * 10.0) + word_index)
                    y = base_y + int(pop)
                    color = (*accent, 255) if word_index == visible - 1 else (255, 255, 255, 255)
                    # Strong shadow keeps captions legible on bright vehicle plates.
                    draw.text((x + 3, y + 3), word, fill=(0, 0, 0, 220), font=font_text)
                    draw.text((x, y), word, fill=color, font=font_text)
                    x += draw.textbbox((0, 0), word + " ", font=font_text)[2]
                    word_index += 1
                base_y += int(font_text.size * 1.22)
    else:
        # --- MOTION GRAPHICS / TECH EXPLAINER ANIMATION ---
        # Kinetic Card with Spring Entry
        entry_t = min(1.0, scene_t / 0.45)
        pop_scale = ease_out_back(entry_t) if entry_t < 1.0 else 1.0

        # Automotive reels keep the vehicle/photo visible. Use a compact lower-third
        # when a real scene plate is supplied, rather than covering it with a giant card.
        card_w = int(width * 0.90) if bg_plate else int(width * 0.84)
        card_h = int(height * 0.16) if bg_plate else int(height * 0.44)
        card_cx = width // 2
        card_cy = int(height * 0.88) if bg_plate else int(height * 0.45)

        # Scale card
        scaled_w = int(card_w * pop_scale)
        scaled_h = int(card_h * pop_scale)
        card_x1 = card_cx - scaled_w // 2
        card_y1 = card_cy - scaled_h // 2
        card_x2 = card_x1 + scaled_w
        card_y2 = card_y1 + scaled_h

        # Semi-transparent glass card
        draw.rounded_rectangle(
            [(card_x1, card_y1), (card_x2, card_y2)],
            radius=24,
            fill=(20, 22, 32, 220),
            outline=(*accent, 190),
            width=2
        )

        # Inner highlight line
        draw.line([(card_x1 + 30, card_y1 + 45), (card_x2 - 30, card_y1 + 45)], fill=(50, 55, 75, 180), width=1)

        # Text inside card
        font_text = get_font(max(28, int(width * 0.040)), is_bold=False)
        text_lines = wrap_text(cue.get("text", ""), font_text, max(100, scaled_w - 60), draw)
        ty = card_y1 + int(scaled_h * 0.22)
        for line in text_lines[:5]:
            draw.text((card_x1 + 32, ty), line, fill=(245, 245, 255, 255), font=font_text)
            ty += int(font_text.size * 1.45)

        # Audio reactive wave simulation at card bottom
        wave_y = card_y2 - 35
        for i in range(16):
            wx = card_x1 + int((scaled_w / 16.0) * (i + 0.5))
            wh = int(8 + 18 * math.sin(t * 8.0 + i * 0.7) * math.cos(t * 3.0))
            draw.line([(wx, wave_y - wh), (wx, wave_y + wh)], fill=(*accent, 220), width=3)

    # 5. Progress indicator is retained for abstract templates only. Automotive
    # reels rely on clean cuts and captions rather than an editor/debug timeline.
    if not bg_plate:
        progress_y = int(height * 0.93)
        draw.line([(int(width * 0.08), progress_y), (int(width * 0.92), progress_y)], fill=(45, 45, 55, 200), width=6)
        progress_w = int((width * 0.84) * ((scene_idx + scene_progress) / float(total_scenes)))
        draw.line([(int(width * 0.08), progress_y), (int(width * 0.08 + progress_w), progress_y)], fill=(*accent, 255), width=6)

    return img.convert("RGB")

def export_project_video(
    project_name: str,
    aspect: str,
    style: str,
    cues: List[Dict[str, Any]],
    audio_path: Optional[str] = None,
    duration: Optional[float] = None,
    fps: int = 30,
    quality: str = "1080p",
    output_dir: Optional[str] = None,
    project_id: Optional[str] = None,
    page_name: Optional[str] = None,
    series_tracker: Optional[str] = None,
    use_agy: bool = False,
    agy_account: Optional[str] = None,
    progress_cb: Optional[Any] = None,
    preserve_cue_timing: bool = False,
    cartoon: Optional[CartoonRender] = None,
) -> Dict[str, Any]:
    """
    Renders an animated broadcast-ready MP4 video with real dynamic motion,
    frame-by-frame streaming directly into FFmpeg with Apple Silicon VideoToolbox acceleration.
    """
    # 1. Determine Dimensions
    if aspect == "9:16":
        dims = (1080, 1920) if quality == "1080p" else (720, 1280) if quality == "720p" else (2160, 3840)
    elif aspect == "16:9":
        dims = (1920, 1080) if quality == "1080p" else (1280, 720) if quality == "720p" else (3840, 2160)
    else:  # 1:1
        side = {"720p": 720, "1080p": 1080, "4K": 2160}[quality]
        dims = (side, side)

    width, height = dims
    safe_name = re.sub(r'[^a-zA-Z0-9_\u0980-\u09FF\u0900-\u097F]', '_', project_name).strip('_') or "vidcraft_video"

    out_folder = Path(output_dir) if output_dir else Path.home() / "Movies" / "VidCraft" / "Exports"
    out_folder.mkdir(parents=True, exist_ok=True)
    out_mp4 = out_folder / f"{safe_name}_{aspect.replace(':', 'x')}_{uuid.uuid4().hex[:12]}.mp4"

    # Initialize StickmanRenderer if needed
    stickman_renderer = None
    if style.lower() == "stick" and HAS_STICKMAN:
        try:
            stickman_renderer = StickmanRenderer()
            print("[VideoAI Exporter] StickmanRenderer loaded for stickman animation")
        except Exception as e:
            print(f"[VideoAI Exporter] Could not initialize StickmanRenderer: {e}")

    # Determine audio duration if available
    audio_file = None
    if audio_path:
        p = Path(audio_path)
        if p.exists() and p.is_file():
            audio_file = str(p.resolve())
        else:
            # Check relative to sidecar cache/audio_renders or audio_output directory
            candidates = [
                Path(__file__).resolve().parents[1] / ".cache" / "audio_renders" / p.name,
                Path(__file__).resolve().parents[1] / "audio_renders" / p.name,
                Path(__file__).resolve().parents[1] / "audio_output" / p.name,
            ]
            for cand in candidates:
                if cand.exists() and cand.is_file():
                    audio_file = str(cand.resolve())
                    break

    if audio_path and not audio_file:
        raise FileNotFoundError("Voiceover file is missing. Upload or generate the voiceover again.")

    audio_dur = duration
    if audio_file:
        probe = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", audio_file],
            capture_output=True, text=True
        )
        if probe.returncode == 0 and probe.stdout.strip():
            try:
                probe_dur = float(probe.stdout.strip())
                if probe_dur > 0:
                    audio_dur = probe_dur
            except ValueError:
                pass

    cue_total = max((c.get("end", 0.0) for c in cues), default=0.0)
    total_dur = audio_dur or cue_total or 15.0
    if preserve_cue_timing:
        total_dur = max(total_dur, cue_total)
    # Ensure reasonable bounds
    total_dur = max(1.0, min(total_dur, 600.0))
    if not cues:
        cues = [{"start": 0.0, "end": total_dur, "text": project_name, "title": "Overview"}]

    if not preserve_cue_timing and total_dur > 0 and cue_total > 0 and abs(total_dur - cue_total) > 0.5:
        scale = total_dur / cue_total
        for c in cues:
            c["start"] = round(c.get("start", 0) * scale, 3)
            c["end"] = round(c.get("end", 1) * scale, 3)

    total_frames = max(1, int(round(total_dur * fps)))

    # --- PRIMARY ENGINE: Universal Chrome CDP (Per-Project GSAP/Antigravity or Canvas-CDP) ---
    project_root = Path(__file__).resolve().parents[3]
    capture_script = project_root / "tools" / "capture_universal.mjs"
    is_gsap = use_agy or style.lower() in ("gsap", "openmotion", "motion-html", "agy")
    scene_info: Optional[Dict[str, Any]] = None

    if cartoon:
        template_dir = CARTOON_TEMPLATE
    elif is_gsap:
        if progress_cb:
            progress_cb(5, "preparing", "Building motion.md & scene workspace..." + (" (Antigravity)" if use_agy else ""))
        from tools.agy_scene_builder import prepare_project_scene
        scene_info = prepare_project_scene(
            project_id=project_id,
            project_name=project_name,
            cues=cues,
            total_dur=total_dur,
            aspect=aspect,
            style=style,
            fps=fps,
            audio_file=audio_file,
            page_name=page_name,
            series_tracker=series_tracker,
            use_agy=use_agy,
            agy_account=agy_account,
        )
        template_dir = Path(scene_info["scene_dir"])
    else:
        template_dir = project_root / "templates" / "canvas-cdp" / "bangla-story"

    err_text = ""
    if capture_script.exists() and template_dir.exists():
        canvas_workspace = None
        try:
            if cartoon:
                canvas_workspace = tempfile.TemporaryDirectory(prefix="vidcraft-cartoon-")
                template_dir = Path(canvas_workspace.name) / "template"
                prepare_cartoon(template_dir, cartoon, cues, aspect, width, height, total_dur)
            elif not is_gsap:
                canvas_workspace = tempfile.TemporaryDirectory(prefix="vidcraft-canvas-")
                workspace_template = Path(canvas_workspace.name) / "template"
                shutil.copytree(
                    template_dir, workspace_template,
                    ignore=shutil.ignore_patterns("data", "renders", "review", ".DS_Store"),
                )
                template_dir = workspace_template
                data_dir = template_dir / "data"
                data_dir.mkdir(parents=True, exist_ok=True)
                captions_json = data_dir / "captions.json"

                import json
                captions_payload = {
                    "duration": round(total_dur, 2),
                    "aspect": aspect,
                    "style": style.lower(),
                    "brand": page_name or project_name or "VidCraft Story",
                    "captions": [
                        {
                            "id": idx + 1,
                            "start": round(c.get("start", 0.0), 3),
                            "end": round(c.get("end", 0.0), 3),
                            "title": c.get("title", f"Scene {idx + 1}"),
                            "text": c.get("text", ""),
                            "speaker": c.get("speaker"),
                            "environment": c.get("environment"),
                            "ai_bg": c.get("ai_bg")
                        }
                        for idx, c in enumerate(cues)
                    ]
                }
                with open(captions_json, "w", encoding="utf-8") as f:
                    json.dump(captions_payload, f, ensure_ascii=False, indent=2)

            node_cmd = [
                "node",
                str(capture_script),
                "video",
                str(out_mp4),
                "--dir", str(template_dir),
                "--fps", str(fps),
                "--width", str(width),
                "--height", str(height),
            ]
            if platform.system() == "Darwin" and _ffmpeg_has_encoder("h264_videotoolbox"):
                node_cmd.append("--videotoolbox")
            if audio_file:
                node_cmd.extend(["--audio", str(audio_file)])

            encoder_label = "Apple VideoToolbox" if "--videotoolbox" in node_cmd else "portable H.264"
            print(f"[VideoAI Exporter] Running Chrome CDP Render ({total_dur:.1f}s, {style}, agy={use_agy}) with {encoder_label}...")
            if progress_cb:
                progress_cb(15, "rendering", f"Starting Chrome CDP render ({total_frames} frames)...")

            logs = deque(maxlen=20)
            with subprocess.Popen(
                node_cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                text=True, encoding="utf-8", errors="replace",
            ) as proc:
                for line in proc.stdout:
                    line = line.strip()
                    match = re.search(r"Rendering:\s*(\d+)%", line)
                    if match and progress_cb:
                        mapped = min(99, 15 + int(int(match.group(1)) * 0.84))
                        progress_cb(mapped, "rendering", line)
                    elif line:
                        logs.append(line)
                ret_code = proc.wait()
            err_text = "\n".join(logs).strip()

            if ret_code == 0 and out_mp4.exists() and out_mp4.stat().st_size > 1000:
                filesize_mb = round(out_mp4.stat().st_size / (1024 * 1024), 2)
                print(f"[VideoAI Exporter] Chrome CDP Render completed: {out_mp4.name} ({filesize_mb} MB)")
                if progress_cb:
                    progress_cb(100, "done", f"Completed {out_mp4.name} ({filesize_mb} MB)")
                return {
                    "status": "success",
                    "video_path": str(out_mp4),
                    "filename": out_mp4.name,
                    "duration": round(total_dur, 2),
                    "filesize_mb": filesize_mb,
                    "width": width,
                    "height": height,
                    "aspect": aspect,
                    "style": style,
                    "scene_dir": scene_info.get("scene_dir") if scene_info else None,
                    "motion_md_path": scene_info.get("motion_md_path") if scene_info else None,
                    "agy_status": scene_info.get("agy_status") if scene_info else "skipped",
                    "agy_message": scene_info.get("agy_message") if scene_info else "",
                }
            else:
                print(f"[VideoAI Exporter] CDP returned code {ret_code}: {err_text[:200] if err_text else 'unknown'}")
                if progress_cb:
                    progress_cb(15, "fallback", f"CDP fallback ({err_text[:120] or 'exit ' + str(ret_code)})")
        except Exception as cdp_err:
            if cartoon:
                raise RuntimeError(f"Cartoon scene render failed: {cdp_err}") from cdp_err
            print(f"[VideoAI Exporter] CDP render exception: {cdp_err}")
        finally:
            if canvas_workspace:
                canvas_workspace.cleanup()

    if cartoon:
        raise RuntimeError(f"Cartoon scene renderer could not produce an MP4: {err_text[-400:] or 'capture engine unavailable'}")

    # --- FALLBACK: Frame-by-frame memory streaming ---
    print(f"[VideoAI Exporter] Streaming {total_frames} rawvideo frames ({total_dur:.1f}s @ {fps}fps) to {out_mp4}")

    # Prepare FFmpeg streaming pipe using rawvideo (10x faster than PNG compression)
    cmd = [
        "ffmpeg", "-v", "error", "-y",
        "-f", "rawvideo",
        "-pix_fmt", "rgb24",
        "-s", f"{width}x{height}",
        "-r", str(fps),
        "-i", "-"
    ]

    if audio_file:
        cmd.extend(["-i", audio_file, "-af", "apad", "-c:a", "aac", "-b:a", "192k"])
    else:
        cmd.extend(["-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo", "-c:a", "aac", "-b:a", "128k"])

    cmd.extend([
        *_video_encoder_args(),
        "-t", f"{total_dur:.3f}",
        "-shortest",
        "-movflags", "+faststart",
        str(out_mp4)
    ])

    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)

    try:
        # Pre-calculate active cue per frame
        for f in range(total_frames):
            if proc.poll() is not None:
                break

            t = f / float(fps)
            # Find matching cue
            active_cue_idx = 0
            for idx, c in enumerate(cues):
                if c.get("start", 0) <= t <= c.get("end", total_dur):
                    active_cue_idx = idx
                    break
                elif c.get("start", 0) <= t:
                    active_cue_idx = idx

            cue = cues[active_cue_idx]

            frame_img = render_dynamic_frame(
                t=t,
                cue=cue,
                scene_idx=active_cue_idx,
                total_scenes=len(cues),
                width=width,
                height=height,
                style_key=style,
                project_name=project_name,
                stickman_renderer=stickman_renderer
            )

            # Direct memory byte streaming to stdin pipe
            proc.stdin.write(frame_img.convert("RGB").tobytes())

        if proc.stdin and not proc.stdin.closed:
            proc.stdin.close()

        stderr_output = b""
        if proc.stderr:
            stderr_output = proc.stderr.read()
        proc.wait()

        if proc.returncode != 0:
            err_msg = stderr_output.decode('utf-8', errors='ignore') if stderr_output else f"FFmpeg error code {proc.returncode}"
            raise RuntimeError(f"FFmpeg render failed: {err_msg}")

    except Exception as e:
        if proc.poll() is None:
            proc.kill()
        raise e

    filesize_mb = round(out_mp4.stat().st_size / (1024 * 1024), 2)
    print(f"[VideoAI Exporter] Render completed: {out_mp4.name} ({filesize_mb} MB)")

    return {
        "status": "success",
        "video_path": str(out_mp4),
        "filename": out_mp4.name,
        "duration": round(total_dur, 2),
        "filesize_mb": filesize_mb,
        "width": width,
        "height": height,
        "aspect": aspect,
        "style": style
    }

