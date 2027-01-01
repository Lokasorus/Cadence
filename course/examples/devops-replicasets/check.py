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
from copy import deepcopy
base = docs[0]["spec"]
def template(spec):
    return spec["template"]
def matches(spec):
    labels = template(spec)["metadata"]["labels"]
    return all(labels.get(k) == v for k,v in spec["selector"]["matchLabels"].items())

scaled = deepcopy(base)
scaled["replicas"] = 5
assert template(base) == template(scaled)
print("same template",base["replicas"],"to",scaled["replicas"])
release = deepcopy(scaled)
container = template(release)["spec"]["containers"][0]
container["env"][0]["value"] = "second"
subprocess.run(["node","--check"],input=container["args"][0],text=True,check=True)
assert template(scaled) != template(release) and matches(release)
print("new template, stable selector")
template(release)["metadata"]["labels"]["app"] = "other"
assert not matches(release)
print("selector mismatch detected")
