import subprocess, yaml
from pathlib import Path
path = Path(".github/workflows/check.yml")
def lint(text):
    return subprocess.run(["actionlint","-no-color","-shellcheck=",
        "-pyflakes=","-"],input=text,text=True,capture_output=True,timeout=15)
source = path.read_text(encoding="utf8")
report = lint(source)
assert report.returncode == 0, report.stdout + report.stderr
flow = yaml.safe_load(source)
jobs = flow["jobs"]
import os, hashlib, json
def build(rows,name):
    Path("input.json").write_text(json.dumps(rows))
    subprocess.run(["node","build.mjs","input.json",name],timeout=5,check=True,
                   env=dict(os.environ,SOURCE_DATE_EPOCH="1704067200"))
    return Path(name).read_bytes()

rows = json.loads(Path("titles.json").read_text())
a = build(rows,"first.json")
b = build(rows[::-1],"second.json")
assert a == b and json.loads(a)["rows"][0]["id"] == 1
rows[0]["title"] = "Tables"
c = build(rows,"third.json")
digest = lambda data: hashlib.sha256(data).hexdigest()
assert digest(a) != digest(c)
print(digest(a))
print("reordering stable, title edit detected")
