import io
import sys
import wave
import json
import pathlib
import onnxruntime
from piper_tts import PiperVoice, PiperConfig

settings = onnxruntime.SessionOptions()
settings.intra_op_num_threads = 2
settings.add_session_config_entry("session.intra_op.allow_spinning", "0")
model = PiperVoice(
    session=onnxruntime.InferenceSession(sys.argv[1], sess_options=settings, providers=['CPUExecutionProvider']),
    config=PiperConfig.from_dict(json.loads(pathlib.Path(sys.argv[1]+'.json').read_text(encoding="utf-8")))
)
buf = io.BytesIO()
with wave.open(buf, 'wb') as stream:
    model.synthesize_wav(sys.stdin.buffer.read().decode('utf-8'), stream)
sys.stdout.buffer.write(buf.getvalue())
