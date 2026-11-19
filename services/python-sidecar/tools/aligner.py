#!/usr/bin/env python3
"""
Audio Alignment and Word-level Transcription Engine using faster-whisper.
Extracts per-word timestamps and generates WebVTT and SRT subtitle files.
"""

import os
import sys
import json
import subprocess
from pathlib import Path
from typing import Dict, Any, List, Optional

_WHISPER_MODELS = {}

def get_whisper_model(model_size: str = "base"):
    global _WHISPER_MODELS
    if model_size not in _WHISPER_MODELS:
        from faster_whisper import WhisperModel
        print(f"[Whisper] Loading model '{model_size}' on CPU (int8)...")
        _WHISPER_MODELS[model_size] = WhisperModel(model_size, device="cpu", compute_type="int8")
    return _WHISPER_MODELS[model_size]


def format_timestamp_vtt(seconds: float) -> str:
    """Format seconds into HH:MM:SS.mmm for WebVTT."""
    hrs = int(seconds // 3600)
    mins = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int(round((seconds - int(seconds)) * 1000))
    return f"{hrs:02d}:{mins:02d}:{secs:02d}.{millis:03d}"


def format_timestamp_srt(seconds: float) -> str:
    """Format seconds into HH:MM:SS,mmm for SRT."""
    hrs = int(seconds // 3600)
    mins = int((seconds % 3600) // 60)
    secs = int(seconds % 60)
    millis = int(round((seconds - int(seconds)) * 1000))
    return f"{hrs:02d}:{mins:02d}:{secs:02d},{millis:03d}"


def generate_vtt_and_srt(segments: List[Dict[str, Any]], vtt_path: Optional[str] = None, srt_path: Optional[str] = None):
    """Generate WebVTT and SRT string and optional files from segment words."""
    vtt_lines = ["WEBVTT", ""]
    srt_lines = []
    
    idx = 1
    for seg in segments:
        words = seg.get("words", [])
        if not words:
            # Fall back to segment timing if no words
            vtt_start = format_timestamp_vtt(seg["start"])
            vtt_end = format_timestamp_vtt(seg["end"])
            vtt_lines.append(f"{vtt_start} --> {vtt_end}")
            vtt_lines.append(seg["text"])
            vtt_lines.append("")

            srt_start = format_timestamp_srt(seg["start"])
            srt_end = format_timestamp_srt(seg["end"])
            srt_lines.append(str(idx))
            srt_lines.append(f"{srt_start} --> {srt_end}")
            srt_lines.append(seg["text"])
            srt_lines.append("")
            idx += 1
            continue

        # Group words into 3-5 word subtitle chunks for snappy Shorts/Reels pacing
        chunk_size = 4
        for i in range(0, len(words), chunk_size):
            chunk = words[i:i + chunk_size]
            c_start = chunk[0]["start"]
            c_end = chunk[-1]["end"]
            c_text = " ".join(w["word"].strip() for w in chunk)

            vtt_lines.append(f"{format_timestamp_vtt(c_start)} --> {format_timestamp_vtt(c_end)}")
            vtt_lines.append(c_text)
            vtt_lines.append("")

            srt_lines.append(str(idx))
            srt_lines.append(f"{format_timestamp_srt(c_start)} --> {format_timestamp_srt(c_end)}")
            srt_lines.append(c_text)
            srt_lines.append("")
            idx += 1

    vtt_content = "\n".join(vtt_lines)
    srt_content = "\n".join(srt_lines)

    if vtt_path:
        Path(vtt_path).parent.mkdir(parents=True, exist_ok=True)
        Path(vtt_path).write_text(vtt_content, encoding="utf-8")
    
    if srt_path:
        Path(srt_path).parent.mkdir(parents=True, exist_ok=True)
        Path(srt_path).write_text(srt_content, encoding="utf-8")

    return vtt_content, srt_content


def transcribe_and_align(
    audio_path: str,
    language: Optional[str] = None,
    model_size: str = "base",
    vtt_path: Optional[str] = None,
    srt_path: Optional[str] = None
) -> Dict[str, Any]:
    """
    Transcribe audio with word-level timing.
    Supports Hindi ('hi'), Bengali ('bn'), English ('en'), or auto-detection.
    """
    src = Path(audio_path).resolve()
    if not src.is_file():
        raise FileNotFoundError(f"Audio file not found: {src}")

    # Prepare 16kHz mono WAV for whisper if not already in optimal format
    temp_wav = src.parent / f"_aligned_{src.stem}.wav"
    subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-i", str(src), "-ar", "16000", "-ac", "1", str(temp_wav)],
        check=True
    )

    try:
        model = get_whisper_model(model_size)
        lang_arg = language if language and language != "auto" else None
        
        segments_gen, info = model.transcribe(
            str(temp_wav),
            language=lang_arg,
            word_timestamps=True,
            vad_filter=True
        )

        segments_data = []
        all_words = []

        for s in segments_gen:
            seg_words = []
            if s.words:
                for w in s.words:
                    word_obj = {
                        "word": w.word.strip(),
                        "start": round(w.start, 3),
                        "end": round(w.end, 3),
                        "probability": round(w.probability, 3)
                    }
                    seg_words.append(word_obj)
                    all_words.append(word_obj)

            segments_data.append({
                "start": round(s.start, 3),
                "end": round(s.end, 3),
                "text": s.text.strip(),
                "words": seg_words
            })

        vtt_str, srt_str = generate_vtt_and_srt(segments_data, vtt_path, srt_path)

        return {
            "status": "success",
            "detected_language": info.language,
            "language_probability": round(info.language_probability, 3),
            "duration": round(info.duration, 2),
            "segments": segments_data,
            "word_count": len(all_words),
            "words": all_words,
            "vtt": vtt_str,
            "srt": srt_str
        }
    finally:
        if temp_wav.exists():
            temp_wav.unlink()


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python aligner.py <audio_path> [lang] [model_size]")
        sys.exit(1)

    audio = sys.argv[1]
    lang = sys.argv[2] if len(sys.argv) > 2 else None
    model_s = sys.argv[3] if len(sys.argv) > 3 else "base"
    res = transcribe_and_align(audio, language=lang, model_size=model_s)
    print(json.dumps(res, indent=2, ensure_ascii=False))
