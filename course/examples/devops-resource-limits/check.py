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
resources = spec["template"]["spec"]["containers"][0]["resources"]
def units(raw,suffix):
    if not raw.endswith(suffix) or not raw[:-len(suffix)].isdecimal():
        raise ValueError("expected positive integer and "+suffix)
    n = int(raw[:-len(suffix)])
    if n == 0:
        raise ValueError("zero request")
    return n

def budget(field):
    values = resources[field]
    return units(values["cpu"],"m"), units(values["memory"],"Mi")
cpu, mem = budget("requests")
assert all(r <= l for r,l in zip((cpu,mem),budget("limits")))
def fit(c,m):
    return min(c//cpu,m//mem,spec["replicas"])

c,m = 1500-600,1024-324
placed = fit(c,m)
assert placed == 2 and fit(250,256) == 1 and fit(249,256) == 0
print("placed",placed,"waiting",spec["replicas"]-placed)
print("remaining",c-placed*cpu,"m",m-placed*mem,"Mi")
try:
    units("256m","Mi")
except ValueError:
    print("incorrect memory unit for this policy")
else:
    raise AssertionError("unit error")
