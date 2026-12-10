"""Restore this source revision's non-code inputs from the matching public release."""
import argparse
import base64
import hashlib
import json
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.parse import quote
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parent


def restore(local_release=None):
    manifest = json.loads((ROOT / "asset-inputs.json").read_text(encoding="utf-8"))
    groups = {}
    for name, entry in manifest["files"].items():
        output = ROOT / name
        if output.is_file() and hashlib.sha256(output.read_bytes()).hexdigest() == entry["sha256"]:
            continue
        groups.setdefault(entry["path"], []).append((output, entry))
    for path, entries in groups.items():
        if local_release:
            body = (local_release / path.removeprefix("/sparkle/")).read_bytes()
        else:
            with urlopen(manifest["origin"] + quote(path), timeout=90) as response:
                body = response.read()
        for output, entry in entries:
            data = body
            if "offset" in entry:
                start = entry["offset"]
                data = base64.b64decode(body[start:start + entry["encodedBytes"]], validate=True)
            if hashlib.sha256(data).hexdigest() != entry["sha256"]:
                raise ValueError(f"Release input failed verification: {output.name}")
            output.parent.mkdir(parents=True, exist_ok=True)
            with NamedTemporaryFile(dir=output.parent, delete=False) as temp:
                temp.write(data)
            Path(temp.name).replace(output)
    print(f"Verified {len(manifest['files'])} Studio inputs.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--local-release", type=Path, help="Use an existing matching Studio build")
    restore(parser.parse_args().local_release)
