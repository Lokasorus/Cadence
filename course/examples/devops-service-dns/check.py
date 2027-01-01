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
deployment, service = docs
template = deployment["spec"]["template"]
def resolve(svc,ready):
    spec = svc["spec"]
    if not spec["selector"].items() <= template["metadata"]["labels"].items():
        return []
    target = spec["ports"][0]["targetPort"]
    ports = {p["name"]:p["containerPort"] for c in template["spec"]["containers"]
             for p in c["ports"]}
    if target not in ports:
        raise ValueError("missing named port")
    return [(name,ports[target]) for name in ready]

assert service["spec"]["ports"][0]["port"] == 80
before = resolve(service,["a","b"])
after = resolve(service,["b","c"])
assert before == [("a",8080),("b",8080)]
assert after == [("b",8080),("c",8080)]
print(service["metadata"]["name"],before,after)
assert not resolve(service,[])
service["spec"]["ports"][0]["targetPort"] = "http"
try:
    resolve(service,["b"])
except ValueError as e:
    print(e)
else:
    raise AssertionError("undetected mapping error")
