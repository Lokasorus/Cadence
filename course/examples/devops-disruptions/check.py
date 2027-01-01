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
deployment, budget = docs
spec = deployment["spec"]
pdb = budget["spec"]
anti = spec["template"]["spec"]["affinity"]["podAntiAffinity"]
term = anti["preferredDuringSchedulingIgnoredDuringExecution"][0]["podAffinityTerm"]
assert term["topologyKey"] == "kubernetes.io/hostname"
assert term["labelSelector"] == pdb["selector"] == spec["selector"]
minimum = pdb["minAvailable"]
def room(healthy):
    return max(0,healthy-minimum)
assert [room(n) for n in (3,2,1)] == [1,0,0]
for hosts in ["AAB","ABC"]:
    assert len(hosts) == spec["replicas"]
    left = len(hosts)-hosts.count("A")
    print(hosts,"after loss",left,"minimum met",left >= minimum)
assert room(spec["replicas"]-1) == 0
