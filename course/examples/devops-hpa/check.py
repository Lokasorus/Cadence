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
from fractions import Fraction
from math import ceil
deployment, hpa = docs
policy = hpa["spec"]
assert policy["scaleTargetRef"]["name"] == deployment["metadata"]["name"]
c = deployment["spec"]["template"]["spec"]["containers"][0]
request = int(c["resources"]["requests"]["cpu"].removesuffix("m"))
target = policy["metrics"][0]["resource"]["target"]["averageUtilization"]
def estimate(samples):
    if not samples or None in samples:
        return "unknown"
    utilization = Fraction(100*sum(samples),len(samples)*request)
    raw = ceil(len(samples)*utilization/target)
    return max(policy["minReplicas"],min(policy["maxReplicas"],raw))

for values,want in [([120,150,180],5),([300]*3,6),([0,0],2),([50,None],"unknown")]:
    answer = estimate(values)
    assert answer == want
    print(values,answer)
