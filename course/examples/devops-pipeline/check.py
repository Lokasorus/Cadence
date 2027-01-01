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
import json, shutil, subprocess, yaml
from pathlib import Path
raw = yaml.safe_load(Path("compose.yaml").read_text())
cli = ["docker-compose"] if shutil.which("docker-compose") else ["docker","compose"]
def render(doc):
    result = subprocess.run(cli + ["-p","plannerlab","-f","-","config","--format","json"],
        input=yaml.safe_dump(doc), capture_output=True, text=True, timeout=20)
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout)
model = render(raw)
from dockerfile_parse import DockerfileParser
from urllib.parse import urlsplit
subprocess.run(["node","--check","server.mjs"],check=True)
compile(Path("browser.py").read_text(),"browser.py","exec")
assert any(x["value"].startswith("npm ci") for x in DockerfileParser(path=".").structure)
assert jobs["packaged"]["needs"] == "source"
steps = jobs["packaged"]["steps"]
commands = [step["run"] for step in steps if "run" in step]
start = next(x for x in commands if "compose up" in x)
test = next(x for x in commands if "browser.py" in x)
assert "--wait " in start and commands.index(start) < commands.index(test)
assert steps[-1]["if"] == "always()" and "compose down" in commands[-1]
def compatible(config):
    p = config["services"]["planner"]
    target = urlsplit(test.split()[-1])
    port = p["ports"][0]
    return (p["environment"]["PLANNER_CONTAINER"] == "1"
            and target.hostname == port["host_ip"] == "127.0.0.1"
            and target.port == int(port["published"])
            and "/ready" in p["healthcheck"]["test"][-1])
assert compatible(model)
print("build before acceptance, readiness and test URL agree")
probe = raw["services"]["planner"]["healthcheck"]["test"]
probe[-1] = probe[-1].replace("/ready","/missing")
broken = render(raw)
assert not compatible(broken)
print("broken probe detected, cleanup declared")
