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
steps = DockerfileParser(path=".").structure
assert sum(x["instruction"]=="FROM" for x in steps) == 2
assert steps[-3]["value"] == "node"
assert json.loads(steps[-1]["value"]) == ["node","server.mjs"]
source = Path("server.mjs").read_text()
assert 'process.env.PLANNER_CONTAINER === "1"' in source
assert '"mongodb://db:27017"' in source
assert '"/ready"' in source and '"/live"' in source
compile(Path("browser.py").read_text(),"browser.py","exec")
def contract(config):
    services = config["services"]
    api, db = services["planner"], services["db"]
    assert not db.get("ports")
    assert db["volumes"][0]["target"] == "/data/db"
    assert api["depends_on"]["db"]["condition"] == "service_healthy"
    assert api["environment"].get("PLANNER_CONTAINER") == "1"
    assert api["ports"][0]["host_ip"] == "127.0.0.1"
    assert api["ports"][0]["target"] == 8080
    assert "/ready" in api["healthcheck"]["test"][-1]
contract(model)
print("two stages, local planner, private database, readiness gate")
raw["services"]["planner"]["environment"]["PLANNER_CONTAINER"] = "0"
wrong = render(raw)
try:
    contract(wrong)
except AssertionError:
    print("temporary database mode rejected")
else:
    raise AssertionError("wrong mode passed")
