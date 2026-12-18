"""Render one continuous, seekable interview and its turn markers per episode."""
import hashlib, io, json, pathlib, subprocess, sys, wave
import imageio_ffmpeg
import numpy as np
from piper_tts import SynthesisConfig
sys.dont_write_bytecode = True
from piper_voice import load_voice, spoken_text

rate = 22050
folder = pathlib.Path('public/audio')
manifest = pathlib.Path('scripts/audio.json')
timings = pathlib.Path('src/radioTiming.json')
keys = json.loads(manifest.read_text(encoding='utf-8'))
series = json.loads(timings.read_text(encoding='utf-8')) if timings.exists() else {}
voices = [load_voice(model) for model in sys.argv[1:3]]

def convert(data, args):
    return subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error',
        *args, 'pipe:1'], input=data, stdout=subprocess.PIPE, check=True).stdout

def render(voice, text):
    wav = io.BytesIO()
    with wave.open(wav, 'wb') as stream:
        voice.synthesize_wav(text, stream, SynthesisConfig(sentence_silence=0.11))
    pcm = convert(wav.getvalue(), ['-i','pipe:0','-ar',str(rate),'-ac','1','-f','f32le'])
    signal = np.frombuffer(pcm, dtype='<f4')
    # Match the two voices' levels and leave headroom for MP3 encoding.
    audible = np.flatnonzero(abs(signal) > .012)
    if not len(audible):
        raise ValueError('Silent speaker')
    signal = signal[max(0,audible[0]-rate//20):audible[-1]+rate//9]
    rms = np.sqrt(np.mean(signal**2))
    return np.tanh(signal * (.108 / max(rms,.01))) * .94

for episode in json.load(sys.stdin.buffer):
    name = episode['id']
    path = folder / ('radio-' + name + '.mp3')
    lines = [spoken_text(text) for text in episode['turns']]
    signature = ['radio-v1', *[pathlib.Path(m).name for m in sys.argv[1:3]], *lines]
    digest = hashlib.sha256(json.dumps(signature).encode()).hexdigest()
    if name in series and path.exists() and path.stat().st_size>10000 and keys.get(path.name)==digest:
        continue
    blocks, points = [], [0]
    for i, line in enumerate(lines):
        signal = render(voices[i%2], line)
        # Each boundary falls inside a pause, even on a seek with frame rounding.
        blocks.extend([np.zeros(round(rate*.16)), signal, np.zeros(round(rate*.26))])
        points.append(round(sum(map(len,blocks))/rate, 3))
    track = np.concatenate(blocks)
    energy = [float(np.sqrt(np.mean(b**2))) for b in np.array_split(track,112)]
    peaks = [round(100*e/max(energy)) for e in energy]
    # Constant bitrate keeps random access accurate on a cached range request.
    mp3 = convert(track.astype('<f4').tobytes(), ['-f','f32le','-ar',str(rate),'-ac','1',
        '-i','pipe:0','-codec:a','libmp3lame','-b:a','64k','-f','mp3'])
    path.write_bytes(mp3)
    series[name] = {'points': points, 'wave': peaks}
    keys[path.name] = digest
    timings.write_text(json.dumps(series, sort_keys=True, indent=2)+'\n', encoding='utf-8')
    manifest.write_text(json.dumps(keys, sort_keys=True, indent=2)+'\n', encoding='utf-8')
    print(name, points[-1], 'seconds', flush=True)
