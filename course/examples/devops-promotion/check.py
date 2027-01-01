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
import hashlib, json
review = jobs["review"]
assert review["environment"] == "planner-review"
assert set(review["needs"]) == {"build","staging"}
upload = jobs["build"]["steps"][-1]["with"]
for key in ["staging","review"]:
    assert jobs[key]["steps"][0]["with"]["name"] == upload["name"]
    assert "needs.build.outputs.digest" in jobs[key]["steps"][1]["env"]["EXPECTED"]
original = b'{"size":20}'
def identify(data):
    return hashlib.sha256(data).hexdigest()
expected = identify(original)
for data,ok in [(original,True),(b'{"size":30}',False)]:
    assert 1 <= json.loads(data)["size"] <= 50
    assert (identify(data) == expected) == ok
    print(json.loads(data)["size"],"approved bytes",ok)
