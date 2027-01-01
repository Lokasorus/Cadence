from pathlib import Path
import subprocess, yaml
import os
cache = Path(os.getenv("CADENCE_SCHEMA_CACHE",".schema-cache"))
cache.mkdir(parents=True,exist_ok=True)
def validate(raw):
    return subprocess.run(["kubeconform","-cache",str(cache),"-strict","-kubernetes-version","1.35.0",
                           "-summary"],input=raw,text=True,capture_output=True,timeout=45)
source = Path("lab.yaml").read_text(encoding="utf8")
report = validate(source)
assert report.returncode == 0, report.stdout + report.stderr
docs = list(yaml.safe_load_all(source))
from dockerfile_parse import DockerfileParser
import json
db_source = Path("db.yaml").read_text()
db_report = validate(db_source)
assert db_report.returncode == 0, db_report.stdout + db_report.stderr
db, db_svc = yaml.safe_load_all(db_source)
app, svc = docs
def endpoint(deploy,service):
    template = deploy["spec"]["template"]
    spec = service["spec"]
    assert spec["selector"].items() <= template["metadata"]["labels"].items()
    container = template["spec"]["containers"][0]
    ports = {p["name"]:p["containerPort"] for p in container["ports"]}
    port = spec["ports"][0]
    return port["port"], ports[port["targetPort"]]
assert endpoint(db,db_svc) == (27017,27017)
assert endpoint(app,svc) == (80,8080)
server = Path("server.mjs").read_text()
assert "mongodb://"+db_svc["metadata"]["name"]+":27017" in server
api = app["spec"]["template"]["spec"]["containers"][0]
assert api["imagePullPolicy"] == "Never" and api["image"] == "planner:lab1"
assert api["env"] == [{"name":"PLANNER_CONTAINER","value":"1"}]
for name in ["startupProbe","readinessProbe","livenessProbe"]:
    probe = api[name]["httpGet"]
    assert probe["port"] == "web" and 'app.get("'+probe["path"]+'"' in server
recipe = DockerfileParser(path=".").structure
assert json.loads(recipe[-1]["value"]) == ["node","server.mjs"]
compile(Path("browser.py").read_text(),"browser.py","exec")
print("db 27017, planner 80 to 8080, three probe routes")
svc["spec"]["ports"][0]["targetPort"] = "absent"
try:
    endpoint(app,svc)
except KeyError:
    print("unresolved backend port rejected")
else:
    raise AssertionError("port mismatch accepted")
