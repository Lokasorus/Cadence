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
import json, os, tempfile, shutil
from dockerfile_parse import DockerfileParser
steps = DockerfileParser(path=".").structure
assert steps[-2]["value"] == "node"
cmd = json.loads(steps[-1]["value"])
assert steps[-1]["instruction"] == "CMD"
with tempfile.TemporaryDirectory() as d:
    for f in steps[2]["value"].split()[:-1]:
        shutil.copy(f,d)
    for name,code,want in [("tasks.json",0,"1 of 2"),("absent.json",2,"missing task file")]:
        p = subprocess.run(cmd,cwd=d,env=dict(os.environ,TASK_FILE=name),
                           capture_output=True,text=True,timeout=5)
        assert p.returncode == code and (p.stdout or p.stderr).strip() == want
        print(code,want)
assert "docker push" not in jobs["image"]["steps"][-1]["run"]
