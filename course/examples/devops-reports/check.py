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
import json, sys
steps = jobs["test"]["steps"]
assert "!cancelled()" in steps[-1]["if"]
assert not steps[1].get("continue-on-error")
location = Path(steps[-1]["with"]["path"])
for args,expected in [(["broken"],1),([],0)]:
    location.unlink(missing_ok=True)
    result = subprocess.run([sys.executable,"report.py",*args],timeout=5)
    report = json.loads(location.read_text())
    assert result.returncode == report["failed"] == expected
    assert len(report["cases"]) == 3
    if expected:
        assert report["cases"][-1] == dict(case="partial",expected=2,actual=1,passed=False)
