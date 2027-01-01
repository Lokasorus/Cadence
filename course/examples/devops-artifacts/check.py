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
import json, os, shutil
steps = jobs["summarize"]["steps"]
config = steps[-1]["with"]
assert config["retention-days"] == 7 and config["if-no-files-found"] == "error"
assert steps[1]["with"]["cache-dependency-path"] == "package-lock.json"
assert steps[2]["run"].startswith("npm ci")
subprocess.run([shutil.which("npm"),"ci","--offline","--ignore-scripts","--no-audit"],
               check=True,capture_output=True,timeout=20)
for version in ["r1","r2"]:
    subprocess.run(["node","summarize.mjs"],env=dict(os.environ,GITHUB_SHA=version),
                   check=True,timeout=5)
    value = json.loads(Path(config["path"]).read_text())
    assert value == dict(revision=version,done=1,total=2)
    print(value["revision"],value["done"],value["total"])
bad = subprocess.run(["node","summarize.mjs"],env=dict(os.environ,GITHUB_SHA=""),
                     capture_output=True,text=True,timeout=5)
assert bad.returncode and "revision required" in bad.stderr
