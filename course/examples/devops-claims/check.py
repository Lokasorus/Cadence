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
from tempfile import TemporaryDirectory
pvc,pod = docs
volume = pod["spec"]["volumes"][0]
step = pod["spec"]["containers"][0]
mount = step["volumeMounts"][0]
assert volume["persistentVolumeClaim"]["claimName"] == pvc["metadata"]["name"]
assert mount["name"] == volume["name"] and mount["mountPath"] == step["args"][1]
def launch(folder):
    return subprocess.check_output(step["command"]+[step["args"][0],folder],
                                   timeout=5,text=True).strip()
with TemporaryDirectory() as persistent, TemporaryDirectory() as other:
    results = [launch(persistent),launch(persistent),launch(other)]
    assert results == ["created Grid","restored Grid","created Grid"]
    print(*results,sep="\n")
