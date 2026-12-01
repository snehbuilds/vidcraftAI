"""
AI Scene Background Generator for Remotion & Canvas Engines
===========================================================
Generates cinematic, person-free 9:16 background scenery for each scene using Flux AI.
Saves backdrops into the Remotion public directory for instant composition.
"""

import os
import sys
import json
import time
import uuid
import random
import ssl
import urllib.parse
import urllib.request
from pathlib import Path
from typing import List, Dict, Any, Optional

# Disable SSL verification for headless macOS envs where certifi root is missing
ssl_ctx = ssl.create_default_context()
ssl_ctx.check_hostname = False
ssl_ctx.verify_mode = ssl.CERT_NONE

WORKSPACE_DIR = Path(__file__).resolve().parents[3]
REMOTION_PUBLIC_SCENES = WORKSPACE_DIR / "templates" / "remotion" / "bangla-story" / "public" / "scenes"
REMOTION_PUBLIC_SCENES.mkdir(parents=True, exist_ok=True)

def generate_procedural_plate(theme: str, dest_path: Path, width: int = 540, height: int = 960):
    """Generates a rich 2D anime/cartoon room background plate (SVG/PNG fallback)."""
    try:
        from PIL import Image, ImageDraw
        has_pil = True
    except ImportError:
        has_pil = False

    # 1. Wall Colors based on theme
    if theme in ["bedroom_night", "book_reveal"]:
        wall_top = "#232A41"
        wall_bottom = "#141826"
        floor_col = "#121420"
        is_night = True
    elif theme == "office":
        wall_top = "#DCE4EB"
        wall_bottom = "#C3CDDA"
        floor_col = "#8C96A5"
        is_night = False
    elif theme == "tea_stall":
        wall_top = "#B4A08C"
        wall_bottom = "#8C7864"
        floor_col = "#6E5F50"
        is_night = False
    else:
        wall_top = "#EBE1D2"
        wall_bottom = "#D2C3AF"
        floor_col = "#AF9B87"
        is_night = False

    floor_y = int(height * 0.68)

    # If dest_path is .jpg and PIL is not available, write .svg
    svg_dest = dest_path.with_suffix(".svg") if not has_pil else dest_path

    svg_content = f'''<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">
  <defs>
    <linearGradient id="wallGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="{wall_top}"/>
      <stop offset="100%" stop-color="{wall_bottom}"/>
    </linearGradient>
  </defs>
  <!-- Wall -->
  <rect x="0" y="0" width="{width}" height="{floor_y}" fill="url(#wallGrad)"/>
  <!-- Floor -->
  <rect x="0" y="{floor_y}" width="{width}" height="{height - floor_y}" fill="{floor_col}"/>
  <line x1="0" y1="{floor_y}" x2="{width}" y2="{floor_y}" stroke="#281E19" stroke-width="3"/>
  <!-- Scenery Details -->
  '''
    if is_night:
        win_x, win_y = int(width * 0.1), int(height * 0.18)
        svg_content += f'''
  <rect x="{win_x}" y="{win_y}" width="160" height="140" fill="#0C101C" stroke="#3C322A" stroke-width="5"/>
  <line x1="{win_x + 80}" y1="{win_y}" x2="{win_x + 80}" y2="{win_y + 140}" stroke="#3C322A" stroke-width="3"/>
  <line x1="{win_x}" y1="{win_y + 70}" x2="{win_x + 160}" y2="{win_y + 70}" stroke="#3C322A" stroke-width="3"/>
  <circle cx="{win_x + 115}" cy="{win_y + 45}" r="20" fill="#FFEBB4"/>
  <circle cx="{win_x + 125}" cy="{win_y + 40}" r="20" fill="#0C101C"/>
'''
    elif theme == "office":
        win_w, win_h = 320, 200
        win_x, win_y = (width - win_w) // 2, int(height * 0.15)
        svg_content += f'''
  <rect x="{win_x}" y="{win_y}" width="{win_w}" height="{win_h}" fill="#8CB0D2" stroke="#323C4B" stroke-width="4"/>
'''
        for by in range(win_y + 16, win_y + win_h, 20):
            svg_content += f'  <line x1="{win_x + 2}" y1="{by}" x2="{win_x + win_w - 2}" y2="{by}" stroke="#FFFFFF" stroke-width="2" opacity="0.7"/>\n'

    svg_content += '</svg>'

    if has_pil and dest_path.suffix.lower() in [".jpg", ".png"]:
        # Use PIL
        from PIL import Image, ImageDraw
        img = Image.new("RGB", (width, height), (220, 210, 195))
        draw = ImageDraw.Draw(img)
        # Gradient
        wt = tuple(int(wall_top[i:i+2], 16) for i in (1, 3, 5))
        wb = tuple(int(wall_bottom[i:i+2], 16) for i in (1, 3, 5))
        fc = tuple(int(floor_col[i:i+2], 16) for i in (1, 3, 5))
        for y in range(0, floor_y, 4):
            r = y / float(floor_y)
            draw.rectangle([(0, y), (width, y + 3)], fill=(int(wt[0]*(1-r)+wb[0]*r), int(wt[1]*(1-r)+wb[1]*r), int(wt[2]*(1-r)+wb[2]*r)))
        draw.rectangle([(0, floor_y), (width, height)], fill=fc)
        draw.line([(0, floor_y), (width, floor_y)], fill=(40, 30, 25), width=3)
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        img.save(str(dest_path), quality=92)
        return str(dest_path)
    else:
        # Save SVG
        dest_path.parent.mkdir(parents=True, exist_ok=True)
        svg_dest.write_text(svg_content, encoding="utf-8")
        return str(svg_dest)
STYLE_SUFFIX = (
    "flat 2D vector animation background illustration, modern Dhaka Kolkata interior, "
    "clean cinematic lighting, anime background art, empty room scenery, absolutely no people or characters, "
    "sharp lines, 8k quality, vertical 9:16"
)

# Standard scene prompt dictionary for rapid fallback
SCENE_PRESETS = {
    "bedroom_night": "middle-class cozy bedroom at night, wooden bed, soft warm lamp light, window with dark street outside",
    "living_room": "minimalist South Asian living room, wooden sofa, modest bookshelf, wall calendar, morning sunlight",
    "tea_stall": "roadside Kolkata tea stall at dusk, vintage kettle, wooden benches, street lamp glow, empty street",
    "office": "corporate packaging factory office, simple metal desk, closed blinds, computer monitor, bright daylight",
    "street_rain": "quiet rainy city street at night, wet asphalt with reflections, closed shop shutters, ambient mood",
    "kitchen": "cozy modest apartment kitchen, steel utensils, tea cups on counter, warm morning glow",
    "book_reveal": "deep burgundy dark aesthetic literary background, subtle gold bokeh, vintage library atmosphere",
    "bank_counter": "modern bank branch counter, glass partitions, teller desk, clean corporate lighting"
}

def synthesize_scene_prompt(scene_text: str, scene_tag: str = "") -> str:
    """Infer visual scenery from narrative text."""
    t = f"{scene_text} {scene_tag}".lower()
    if any(k in t for k in ["অফিস", "office", "কোম্পানি", "চাকরি", "company", "প্যাকেজিং"]):
        return SCENE_PRESETS["office"]
    elif any(k in t for k in ["চা", "চায়ের দোকান", "দোকান", "চাচা", "পাড়া", "রাস্তা", "street"]):
        return SCENE_PRESETS["tea_stall"]
    elif any(k in t for k in ["রান্না", "ভাত", "মাছ", "খাওয়া", "kitchen", "থালা"]):
        return SCENE_PRESETS["kitchen"]
    elif any(k in t for k in ["রাত", "ঘুমানো", "বিছানা", "দরজা", "night", "কষ্ট", "দরজার বাইরে"]):
        return SCENE_PRESETS["bedroom_night"]
    elif any(k in t for k in ["বই", "কাফকা", "মেটামরফোসিস", "book", "kafka", "শিক্ষা"]):
        return SCENE_PRESETS["book_reveal"]
    elif any(k in t for k in ["টাকা", "বেতন", "ব্যাংক", "salary", "সঞ্চয়", "এটিএম", "atm"]):
        return SCENE_PRESETS["bank_counter"]
    return SCENE_PRESETS["living_room"]

def generate_scene_image(
    prompt: str,
    output_filename: Optional[str] = None,
    width: int = 540,
    height: int = 960,
    seed: Optional[int] = None
) -> str:
    """
    Calls Flux via Pollinations API to render a 9:16 background frame.
    Returns the path relative to Remotion's public folder (e.g. 'scenes/scene_01.jpg').
    """
    if not output_filename:
        output_filename = f"scene_{uuid.uuid4().hex[:8]}.jpg"

    dest_path = REMOTION_PUBLIC_SCENES / output_filename
    if dest_path.exists() and dest_path.stat().st_size > 10000:
        return f"scenes/{output_filename}"

    full_prompt = f"{prompt}, {STYLE_SUFFIX}"
    encoded = urllib.parse.quote(full_prompt)
    s = seed or random.randint(1000, 999999)
    url = f"https://image.pollinations.ai/prompt/{encoded}?width={width}&height={height}&model=flux&nologo=true&seed={s}"

    print(f"[AI Scene Generator] Generating: {prompt[:50]}... -> {output_filename}")
    try:
        req = urllib.request.Request(url, headers={"User-Agent": "VideoAI/2.0"})
        with urllib.request.urlopen(req, timeout=35, context=ssl_ctx) as resp:
            data = resp.read()
            if len(data) > 1000:
                dest_path.write_bytes(data)
                print(f"[AI Scene Generator] Saved successfully to {dest_path}")
                return f"scenes/{output_filename}"
    except Exception as e:
        print(f"[AI Scene Generator] Warning: Online AI generation unavailable ({e}). Generating high-quality procedural plate fallback.")
        detected_key = "living_room"
        for k in SCENE_PRESETS:
            if k in prompt:
                detected_key = k
                break
        generate_procedural_plate(detected_key, dest_path, width, height)
        return f"scenes/{output_filename}"

def generate_scenes_for_cues(cues: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Generates background plates for an entire script/story cue list."""
    enriched = []
    for idx, cue in enumerate(cues):
        text = cue.get("text", "")
        tag = cue.get("tag", "")
        prompt = cue.get("bg_prompt") or synthesize_scene_prompt(text, tag)
        filename = f"scene_{idx + 1:02d}.jpg"
        bg_rel = generate_scene_image(prompt, output_filename=filename)
        
        cue_copy = dict(cue)
        cue_copy["ai_bg"] = bg_rel
        enriched.append(cue_copy)
    return enriched

if __name__ == "__main__":
    test_prompt = SCENE_PRESETS["bedroom_night"]
    rel_path = generate_scene_image(test_prompt, "test_bedroom.jpg")
    print(f"Result: {rel_path}")
