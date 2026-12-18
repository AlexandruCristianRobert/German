"""Private, one-shot German speech recognition from 16 kHz mono PCM on stdin."""

import json
import os
from pathlib import Path
import sys

RATE = 16000
MAX_BYTES = 46 * RATE * 2


def recognize(directory: Path, raw: bytes) -> str:
    if len(raw) % 2 or not (RATE // 2 <= len(raw) <= MAX_BYTES):
        raise ValueError("Invalid PCM length")
    # The tokenizer must be present to avoid the library's remote fallback.
    for name in ("config.json", "model.bin", "tokenizer.json", "vocabulary.txt"):
        if not (directory / name).is_file():
            raise FileNotFoundError(name)
    os.environ["HF_HUB_OFFLINE"] = "1"
    os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
    os.environ["TOKENIZERS_PARALLELISM"] = "false"
    import numpy as np

    audio = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768
    if np.max(np.abs(audio)) < 0.001:
        return ""
    from faster_whisper import WhisperModel

    engine = WhisperModel(
        str(directory.resolve()), device="cpu", compute_type="int8",
        cpu_threads=min(os.cpu_count() or 2, 4), local_files_only=True,
    )
    segments, _ = engine.transcribe(
        audio, language="de", task="transcribe", beam_size=3, temperature=0.0,
        condition_on_previous_text=False, vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 650, "speech_pad_ms": 250},
    )
    return " ".join(segment.text.strip() for segment in segments if segment.text.strip())


if __name__ == "__main__":
    text = recognize(Path(sys.argv[1]), sys.stdin.buffer.read(MAX_BYTES + 1))
    sys.stdout.buffer.write(json.dumps({"text": text}, ensure_ascii=False).encode("utf-8"))
