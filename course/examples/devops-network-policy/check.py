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
policy,service,db,api,reports = docs
spec = policy["spec"]
assert spec["podSelector"]["matchLabels"] == service["spec"]["selector"] == db["metadata"]["labels"]
rule, = spec["ingress"]
peer, = rule["from"]
assert set(peer) == {"podSelector"}
def permits(client,port,same_namespace):
    tags = client["metadata"]["labels"]
    matches = peer["podSelector"]["matchLabels"].items() <= tags.items()
    return same_namespace and matches and {"port":port,"protocol":"TCP"} in rule["ports"]
assert permits(api,27017,True)
assert not permits(reports,27017,True)
assert not permits(api,27018,True) and not permits(api,27017,False)
for client in [api,reports]:
    code = client["spec"]["containers"][0]["args"][0]
    subprocess.run(["node","--check"],input=code,text=True,check=True)
print("planner allowed, other label, port and namespace excluded")
