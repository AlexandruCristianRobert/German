"""Generate German audio locally using a supplied Piper voice model."""
import hashlib, json, io, pathlib, re, subprocess, sys, wave
import imageio_ffmpeg
from piper_tts import PiperVoice, PiperConfig
import onnxruntime

folder = pathlib.Path('public/audio')
folder.mkdir(exist_ok=True, parents=True)
options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 2
options.add_session_config_entry("session.intra_op.allow_spinning", "0")
model = sys.argv[1]
class GermanVoice(PiperVoice):
    def phonemize(self, text):
        sentences = super().phonemize(text)
        # Older German models expect one IPA symbol for the ich-Laut.
        if '\u0327' not in self.config.phoneme_id_map:
            return [list(''.join(tokens).replace('c\u0327', 'ç')) for tokens in sentences]
        return sentences

voice = GermanVoice(session=onnxruntime.InferenceSession(model, sess_options=options, providers=['CPUExecutionProvider']),
                   config=PiperConfig.from_dict(json.loads(pathlib.Path(model+'.json').read_text(encoding="utf-8"))))
ffmpeg = imageio_ffmpeg.get_ffmpeg_exe()
terms = {
    'CI/CD': 'Ce I und Ce De', 'CI': 'Ce I', 'CD': 'Ce De', 'YAML': 'Jämmel',
    'C#': 'C Sharp', 'AZ-400': 'A Zett vierhundert', 'SQL': 'Es Ku El',
    'HTTP': 'Ha Te Te Pe', 'API': 'A Pe I', 'UI': 'U I', 'URL': 'U Er El',
    'CPU': 'Ce Pe U', 'PR': 'Pe Er', 'JSON': 'Dschejson', 'DevOps': 'Dew Ops',
    'Pipeline': 'Peiplein', 'Pipelines': 'Peipleins', 'Repository': 'Repositori',
    'Cloud': 'Klaud', 'Azure': 'Äscher', 'Feature': 'Fietschör', 'Branch': 'Bräntsch',
    'Build': 'Bild', 'Deployment': 'Diploiment', 'Pull Request': 'Pull Rikwäst',
    'Commit': 'Kommít', 'Review': 'Riwjuh', 'Code': 'Kohd', 'Merge': 'Mördsch'
}
manifest = pathlib.Path('scripts/audio.json')
fingerprints = json.loads(manifest.read_text()) if manifest.exists() else {}
items = json.loads(sys.stdin.buffer.read().decode('utf-8'))
for item in sorted(items, key=lambda item: (folder / (item['file'] + '.mp3')).exists()):
    file = folder / (item['file'] + '.mp3')
    text = item['text']
    for term, spoken in terms.items():
        text = re.sub(r'(?<!\w)' + re.escape(term) + r'(?!\w)', spoken, text)
    revision = ':ich-v2:' if 'kerstin' in model else ':'
    fingerprint = (pathlib.Path(model).name + revision if '-dialog-' in file.name else '') + text
    key = hashlib.sha256(fingerprint.encode()).hexdigest()
    if fingerprints.get(file.name) == key and file.exists() and file.stat().st_size > 512:
        continue
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as stream:
        voice.synthesize_wav(text, stream)
    out = subprocess.run([ffmpeg,'-loglevel','error','-i','pipe:0','-ac','1','-codec:a','libmp3lame',
        '-b:a','56k','-f','mp3','pipe:1'],input=buf.getvalue(),stdout=subprocess.PIPE,check=True)
    file.write_bytes(out.stdout)
    fingerprints[file.name] = key
    manifest.write_text(json.dumps(fingerprints, indent=2, sort_keys=True) + '\n')
    print(file, len(out.stdout), flush=True)
