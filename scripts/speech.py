"""Generate German audio locally using a supplied Piper voice model."""
import hashlib, json, io, pathlib, subprocess, sys, wave
import imageio_ffmpeg
sys.dont_write_bytecode = True
from piper_tts.config import SynthesisConfig
from piper_voice import load_voice, spoken_text

folder = pathlib.Path('public/audio')
folder.mkdir(exist_ok=True, parents=True)
model = sys.argv[1]
voice = load_voice(model)
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
manifest = pathlib.Path('scripts/audio.json')
fingerprints = json.loads(manifest.read_text()) if manifest.exists() else {}
items = json.loads(sys.stdin.buffer.read().decode('utf-8'))
for item in sorted(items, key=lambda item: (folder / (item['file'] + '.mp3')).exists()):
    file = folder / (item['file'] + '.mp3')
    text = spoken_text(item['text'])
    revision = ':ich-v2:' if 'kerstin' in model else ':'
    presentation = file.name.startswith('talk-') and file.name.endswith('-model.mp3')
    if presentation:
        revision = ':length-1.10:pause-0.18:'
    fingerprint = (pathlib.Path(model).name + revision if '-dialog-' in file.name or file.name.startswith(('talk-', 'einsatz-')) else '') + text
    key = hashlib.sha256(fingerprint.encode()).hexdigest()
    if fingerprints.get(file.name) == key and file.exists() and file.stat().st_size > 512:
        continue
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as stream:
        config = SynthesisConfig(length_scale=1.1, sentence_silence=0.18) if presentation else None
        voice.synthesize_wav(text, stream, syn_config=config)
    out = subprocess.run([ffmpeg,'-loglevel','error','-i','pipe:0','-ac','1','-codec:a','libmp3lame',
        '-b:a','56k','-f','mp3','pipe:1'],input=buf.getvalue(),stdout=subprocess.PIPE,check=True)
    file.write_bytes(out.stdout)
    fingerprints[file.name] = key
    manifest.write_text(json.dumps(fingerprints, indent=2, sort_keys=True) + '\n')
    print(file, len(out.stdout), flush=True)
