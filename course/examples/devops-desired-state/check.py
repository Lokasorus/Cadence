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
desired = docs[0]["spec"]["replicas"]
def observation(active,ready):
    if not 0 <= ready <= active:
        raise ValueError("inconsistent observation")
    change = desired-active
    return change, max(0,desired-ready)
for active,ready,expect in [(1,1,(1,1)),(2,1,(0,1)),(2,2,(0,0)),(3,3,(-1,0))]:
    result = observation(active,ready)
    assert result == expect
    print(active,ready,"change and ready gap",result)
bad = source.replace("replicas: 2",'replicas: "two"')
assert validate(bad).returncode != 0
print("invalid replica type rejected")
