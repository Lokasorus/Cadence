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
spec = docs[0]["spec"]
init, main = spec["initContainers"][0], spec["containers"][0]
for step in [init,main]:
    m = step["volumeMounts"][0]
    assert m["name"] == spec["volumes"][0]["name"]
    assert m["mountPath"] == step["args"][1]
assert main["volumeMounts"][0]["readOnly"]
def run(step,folder):
    return subprocess.run(step["command"]+[step["args"][0],folder],
                          capture_output=True,text=True,timeout=5)
with tempfile.TemporaryDirectory() as shared, tempfile.TemporaryDirectory() as new:
    assert run(init,shared).stdout.strip() == "prepared"
    for attempt in range(2):
        assert run(main,shared).stdout.strip() == "Grid"
    print("two reads from shared directory")
    missing = run(main,new)
    assert missing.returncode and "ENOENT" in missing.stderr
    print("fresh directory needs initialization")
