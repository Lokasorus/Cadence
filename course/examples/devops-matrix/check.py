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
from itertools import product
import os
strategy = jobs["paths"]["strategy"]
m = strategy["matrix"]
assert set(m) == {"os","node"}
pairs = list(product(m["os"],m["node"]))
required = set(product(["ubuntu-24.04","windows-2025"],["24.14.0","26.7.0"]))
assert len(pairs) == 4 and set(pairs) == required
assert strategy["max-parallel"] == 2 and not strategy["fail-fast"]
print("requested pairs",len(pairs))
def local(version):
    return subprocess.run(["node","paths.mjs"],capture_output=True,
        text=True,env=dict(os.environ,EXPECT_NODE=version),timeout=8)
ok, wrong = local("26.7.0"), local("24.14.0")
assert ok.returncode == 0 and ok.stdout.strip() == "path passed"
assert wrong.returncode and "runtime mismatch" in wrong.stderr
print("one local runtime verified, mismatch detected")
