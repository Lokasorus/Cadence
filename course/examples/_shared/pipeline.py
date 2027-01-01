"""One writer. Keep old versions and replace a local pointer only after validation."""
import json
import os
from pathlib import Path
from clean import clean
from study import START,END

def encode(value):
    return json.dumps(value,sort_keys=True,ensure_ascii=False,indent=2)+"\n"

def publish(data,root,version):
    root = Path(root)
    if not version.isalnum():
        raise ValueError("invalid snapshot name")
    root.mkdir(exist_ok=True)
    dest = root/version
    dest.mkdir()
    raw = dest/"raw.json"
    raw.write_text(encode(data),encoding="utf-8")
    frozen = json.loads(raw.read_text(encoding="utf-8"))
    rows,issues = clean(frozen)
    counts = [len(frozen["events"]),len(rows),sum(r["seconds"] for r in rows)]
    if counts!=[21,16,6790]:
        raise ValueError("control mismatch")
    result = {"version":version,"start":START.isoformat(),"stop":END.isoformat(),
              "counts":counts,"events":rows,"issues":[list(i) for i in issues]}
    report = dest/"clean.json"
    report.write_text(encode(result),encoding="utf-8")
    if json.loads(report.read_text(encoding="utf-8"))!=result:
        raise ValueError("round trip")
    next_file = root/"next.txt"
    next_file.write_text(version,encoding="utf-8")
    os.replace(next_file,root/"current.txt")
    return result

def current(root):
    root = Path(root)
    version = (root/"current.txt").read_text(encoding="utf-8")
    return json.loads((root/version/"clean.json").read_text(encoding="utf-8"))
