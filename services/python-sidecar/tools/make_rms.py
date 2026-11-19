#!/usr/bin/env python3
"""
Speech-to-Mouth RMS Loudness Curve Generator.
Converts any audio file to a normalized [0.0 - 1.0] volume array matched to target FPS (default 30fps).
Directly drives SVG character mouth opening, waveform visualizers, and kinetic scale bounces.
"""

import sys
import json
import subprocess
import numpy as np
from pathlib import Path
from typing import List, Optional

def generate_rms(audio_path: str, output_path: Optional[str] = None, fps: int = 30) -> List[float]:
    """
    Extracts frame-by-frame RMS volume values normalized to [0.0, 1.0].
    
    Parameters:
      audio_path: Path to the input audio (mp3, wav, etc.)
      output_path: Optional JSON destination path
      fps: Frames per second (default: 30)
    
    Returns:
      List of float values representing mouth/energy curve for each video frame.
    """
    sample_rate = fps * 1000  # e.g., 30 * 1000 = 30000 Hz, so 1 frame = exactly 1000 samples
    cmd = [
        "ffmpeg",
        "-v", "error",
        "-i", str(audio_path),
        "-ac", "1",
        "-ar", str(sample_rate),
        "-f", "f32le",
        "-"
    ]
    raw = subprocess.run(cmd, capture_output=True, check=True).stdout
    audio_data = np.frombuffer(raw, dtype=np.float32)

    frame_chunk = 1000
    num_frames = len(audio_data) // frame_chunk
    if num_frames == 0:
        return [0.0]

    rms = np.array([
        np.sqrt(np.mean(audio_data[i * frame_chunk : (i + 1) * frame_chunk] ** 2))
        for i in range(num_frames)
    ])

    peak = max(rms.max(), 1e-9)
    normalized = rms / peak
    result = [round(float(x), 3) for x in normalized]

    if output_path:
        out_file = Path(output_path)
        out_file.parent.mkdir(parents=True, exist_ok=True)
        with open(out_file, "w", encoding="utf-8") as f:
            json.dump(result, f)
        print(f"[RMS] {num_frames} frames ({num_frames / fps:.2f}s) written to {output_path}")

    return result


if __name__ == "__main__":
    if len(sys.argv) < 3:
        print("Usage: python make_rms.py <input_audio> <output_json> [fps]")
        sys.exit(1)
    
    fps_val = int(sys.argv[3]) if len(sys.argv) > 3 else 30
    generate_rms(sys.argv[1], sys.argv[2], fps=fps_val)
