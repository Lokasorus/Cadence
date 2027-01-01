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
import tempfile
svc,sts = docs
spec = sts["spec"]
assert svc["spec"]["clusterIP"] == "None"
assert svc["metadata"]["name"] == spec["serviceName"]
worker = spec["template"]["spec"]["containers"][0]
assert worker["volumeMounts"][0]["name"] == spec["volumeClaimTemplates"][0]["metadata"]["name"]
def run(i,folder):
    name = sts["metadata"]["name"]+"-"+str(i)
    return subprocess.run(worker["command"]+[worker["args"][0],folder,"once"],
        env=dict(os.environ,HOSTNAME=name),capture_output=True,text=True,timeout=5)
with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
    for i,d,expect in [(0,a,"created"),(1,b,"created"),(0,a,"resumed")]:
        result = run(i,d)
        assert result.stdout.strip() == expect+" indexer-"+str(i)
        print(result.stdout.strip())
    wrong = run(1,a)
    assert wrong.returncode and "wrong partition" in wrong.stderr
