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
import copy, os, sys
def allowed(doc):
    job = doc["jobs"]["verify"]
    return (doc["permissions"] == {} and doc["on"] == ["pull_request"]
            and job["permissions"] == {"contents":"read"}
            and job["steps"][0]["with"]["persist-credentials"] is False
            and "secrets." not in yaml.safe_dump(doc))
assert allowed(flow)
changed = copy.deepcopy(flow)
changed["jobs"]["verify"]["permissions"]["contents"] = "write"
assert not allowed(changed)
size = jobs["verify"]["steps"][1]["env"]["PAGE_SIZE"]
for value, success in [(size,True),("",False),("0",False)]:
    p = subprocess.run([sys.executable,"pages.py"],env=dict(os.environ,PAGE_SIZE=value),
                       text=True,capture_output=True,timeout=5)
    assert (p.returncode == 0) == success
    assert (p.stdout if success else p.stderr).strip() == (
        "3" if success else "invalid page size")
print("3 pages, invalid inputs rejected")
print("write permission rejected")
