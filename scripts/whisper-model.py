"""Install the public faster-whisper-small weights, verifying each download."""
import hashlib
from pathlib import Path
import shutil
import tempfile
from urllib.request import urlopen

REVISION = "536b0662742c02347bc0e980a01041f333bce120"
ROOT = Path(__file__).resolve().parents[1] / ".voice" / "whisper-small"
FILES = {
    "config.json": "b55496ac7940a7ae47d2c01eab40edfd8701feec1229d9cce3b40014383fb828",
    "tokenizer.json": "fb7b63191e9bb045082c79fd742a3106a12c99513ab30df4a0d47fa6cb6fd0ab",
    "vocabulary.txt": "34ce3fe1c5041027b3f8d42912270993f986dbc4bb34cf27f951e34a1e453913",
    "model.bin": "3e305921506d8872816023e4c273e75d2419fb89b24da97b4fe7bce14170d671",
}


def verify(file: Path, digest: str) -> None:
    with file.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != digest:
            raise ValueError(f"{file.name} does not match the pinned model revision")


if __name__ == "__main__":
    ROOT.mkdir(parents=True, exist_ok=True)
    for name, digest in FILES.items():
        target = ROOT / name
        if target.exists():
            verify(target, digest)
        else:
            url = f"https://huggingface.co/Systran/faster-whisper-small/resolve/{REVISION}/{name}"
            print("Downloading", name, flush=True)
            with tempfile.TemporaryDirectory(dir=ROOT) as folder:
                part = Path(folder) / name
                with urlopen(url, timeout=120) as source, part.open("xb") as out:
                    shutil.copyfileobj(source, out)
                verify(part, digest)
                part.rename(target)
        print("Verified", name)
