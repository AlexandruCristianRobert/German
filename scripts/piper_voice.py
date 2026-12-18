"""Shared pronunciation and model settings for German speech generation."""
import json, pathlib, re
from piper_tts import PiperVoice, PiperConfig
import onnxruntime

options = onnxruntime.SessionOptions()
options.intra_op_num_threads = 2
options.add_session_config_entry("session.intra_op.allow_spinning", "0")

class GermanVoice(PiperVoice):
    def phonemize(self, text):
        sentences = super().phonemize(text)
        # Older German models expect one IPA symbol for the ich-Laut.
        if '\u0327' not in self.config.phoneme_id_map:
            return [list(''.join(tokens).replace('c\u0327', 'ç')) for tokens in sentences]
        return sentences


def load_voice(model):
    return GermanVoice(
        session=onnxruntime.InferenceSession(model, sess_options=options, providers=['CPUExecutionProvider']),
        config=PiperConfig.from_dict(json.loads(pathlib.Path(model+'.json').read_text(encoding="utf-8"))))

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

def spoken_text(text):
    for term, spoken in terms.items():
        text = re.sub(r'(?<!\w)' + re.escape(term) + r'(?!\w)', spoken, text)
    return text
