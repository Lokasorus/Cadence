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
spec = docs[0]["spec"]
rules = spec["strategy"]["rollingUpdate"]
n = spec["replicas"]
ceiling = n + rules["maxSurge"]
floor = n - rules["maxUnavailable"]
assert spec["minReadySeconds"] < spec["progressDeadlineSeconds"]
def wave(old,new,available):
    if old + new + 1 > ceiling:
        raise ValueError("no surge capacity")
    if old-1+new+int(available) < floor:
        return old,new
    return old-1,new+1
assert wave(4,0,False) == (4,0)
old,new = n,0
for _ in range(n):
    old,new = wave(old,new,True)
    assert old + new >= floor
    print("old",old,"new",new)
assert (old,new) == (0,4)
