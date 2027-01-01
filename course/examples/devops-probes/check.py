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
c = docs[0]["spec"]["containers"][0]
subprocess.run(["node","--check"],input=c["args"][0],text=True,check=True)
def decision(name,samples):
    limit = c[name]["failureThreshold"]
    misses = 0
    for code in samples:
        healthy = 200 <= code < 400
        if healthy and name == "startupProbe":
            return "started"
        misses = 0 if healthy else misses+1
        if misses == limit:
            return "withdraw" if name == "readinessProbe" else "restart"
    return "no threshold reached"
assert decision("startupProbe",[503]*4+[200]) == "started"
assert decision("startupProbe",[404]*8) == "restart"
assert decision("livenessProbe",[503,503,200,503]) == "no threshold reached"
assert decision("readinessProbe",[503,503]) == "withdraw"
assert decision("livenessProbe",[503]*3) == "restart"
for name in ["startupProbe","readinessProbe","livenessProbe"]:
    print(name,c[name]["httpGet"]["path"],c[name]["failureThreshold"])
