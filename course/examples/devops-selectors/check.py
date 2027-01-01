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
ns,pod,svc = docs
meta = pod["metadata"]
scope = svc["metadata"]["namespace"]
assert scope == ns["metadata"]["name"] == meta["namespace"]
labels = meta["labels"]
inventory = [(scope,"stable",labels),
             (scope,"worker",dict(labels,component="worker")),
             (scope,"preview",dict(labels,track="preview")),
             ("other","remote",labels)]

def choose(selector):
    return [name for space,name,tags in inventory
            if space == scope and selector.items() <= tags.items()]

rule = svc["spec"]["selector"]
assert choose(rule) == ["stable"]
print("stable only",choose(rule))
broad = {k:v for k,v in rule.items() if k != "track"}
assert choose(broad) == ["stable","preview"]
print("without track",choose(broad))
assert choose(dict(rule,track="stabel")) == []
print("typo produced no candidates")
