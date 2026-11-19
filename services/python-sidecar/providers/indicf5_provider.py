import os
import sys
import time
from pathlib import Path
from typing import Optional, Dict, Any

# Ensure matplotlib cache dir doesn't error
os.environ["MPLCONFIGDIR"] = "/tmp/matplotlib_cache"

_INDICF5_MODEL = None

def get_indicf5_model(speed: float = 1.0):
    global _INDICF5_MODEL
    if _INDICF5_MODEL is None:
        import torch
        import soundfile as sf
        import torchaudio

        # Monkeypatch torchaudio.load to use soundfile (bypasses missing torchcodec backend on macOS Apple Silicon)
        def _custom_torchaudio_load(uri, *args, **kwargs):
            data, sr = sf.read(uri, dtype="float32")
            tensor = torch.from_numpy(data)
            if tensor.ndim == 1:
                tensor = tensor.unsqueeze(0)
            elif tensor.ndim == 2:
                tensor = tensor.t()
            return tensor, sr

        torchaudio.load = _custom_torchaudio_load

        from transformers import AutoModel
        print("[IndicF5] Loading ai4bharat/IndicF5 model weights...")
        _INDICF5_MODEL = AutoModel.from_pretrained("ai4bharat/IndicF5", trust_remote_code=True)
    
    _INDICF5_MODEL.config.speed = speed
    return _INDICF5_MODEL


def synthesize_indicf5(
    text: str,
    output_path: str,
    ref_audio_path: Optional[str] = None,
    ref_text: Optional[str] = None,
    speed: float = 1.0
) -> Dict[str, Any]:
    """
    Synthesize speech using local IndicF5 zero-shot cloning.
    Works offline with 11 Indic languages including Hindi and Bengali.
    """
    import numpy as np
    import soundfile as sf
    try:
        from config import DEFAULT_INDICF5_REF_AUDIO, DEFAULT_INDICF5_REF_TEXT
    except ImportError:
        from ..config import DEFAULT_INDICF5_REF_AUDIO, DEFAULT_INDICF5_REF_TEXT

    ref_audio = ref_audio_path or DEFAULT_INDICF5_REF_AUDIO
    ref_transcript = ref_text or DEFAULT_INDICF5_REF_TEXT

    model = get_indicf5_model(speed=speed)
    start_time = time.time()
    
    print(f"[IndicF5] Synthesizing '{text[:30]}...' with ref {ref_audio}")
    audio = model(text, ref_audio_path=ref_audio, ref_text=ref_transcript)
    latency = time.time() - start_time

    if audio.dtype == np.int16:
        audio = audio.astype(np.float32) / 32768.0

    out_file = Path(output_path)
    out_file.parent.mkdir(parents=True, exist_ok=True)
    sf.write(str(out_file), np.array(audio, dtype=np.float32), samplerate=24000)
    duration = len(audio) / 24000.0

    return {
        "status": "success",
        "provider": "indicf5",
        "audio_path": str(out_file),
        "duration": duration,
        "latency_sec": round(latency, 2),
        "text": text
    }
