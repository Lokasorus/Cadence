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
_, svc, ingress = docs
route = yaml.safe_load(Path("route.yaml").read_text())["spec"]
rule = ingress["spec"]["rules"][0]
p = rule["http"]["paths"][0]
target = p["backend"]["service"]
alternative = route["rules"][0]
backend = alternative["backendRefs"][0]
assert target["name"] == backend["name"] == svc["metadata"]["name"]
assert target["port"]["number"] == backend["port"] == svc["spec"]["ports"][0]["port"]
assert [rule["host"]] == route["hostnames"]
assert p["pathType"] == "Prefix"
assert alternative["matches"][0]["path"] == {"type":"PathPrefix","value":p["path"]}
def selected(host,path):
    base = p["path"]
    return host == rule["host"] and (path == base or path.startswith(base+"/"))
for suffix,ok in [("",True),("/grid",True),("guide",False)]:
    assert selected("planner.test","/study"+suffix) == ok
    print("/study"+suffix,ok)
assert not selected("other.test","/study")
