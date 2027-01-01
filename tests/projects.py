"""Rebuild each trusted lesson in a disposable folder using only listed files."""
import json
from pathlib import Path
from browser_examples import render


def exercise(root, key):
    base = Path("course/examples") / key
    manifest = json.loads((base / "lesson.json").read_text("utf8"))
    entry = manifest["entry"]
    assert entry in manifest["files"]
    for name in manifest["files"]:
        path = root / name
        assert path.resolve().is_relative_to(root.resolve())
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes((base / name).read_bytes())
    if manifest["runtime"] == "browser":
        assert entry == "index.html"
        return render(root, (root / entry).read_text("utf8"), key)
    raise ValueError(manifest["runtime"])
