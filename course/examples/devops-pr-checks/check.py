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
import os, sys, itertools
subprocess.run([sys.executable,"pagination.py"],check=True)
gate = jobs["gate"]
assert set(gate["needs"]) == {"syntax","behavior"}
assert gate["if"] == "always()"
states = ["success","failure","cancelled","skipped"]
passed = []
for a,b in itertools.product(states,repeat=2):
    p = subprocess.run([sys.executable,"-c",gate["steps"][0]["run"]],
        env=dict(os.environ,SYNTAX=a,BEHAVIOR=b),capture_output=True,timeout=5)
    if p.returncode == 0:
        passed.append((a,b))
    else:
        assert b"required check failed" in p.stderr
assert passed == [("success","success")]
print("16 combinations, 1 accepted")
