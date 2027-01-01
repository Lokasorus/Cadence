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
account,role,binding = docs
subject, = binding["subjects"]
rule, = role["rules"]
assert subject == {"kind":"ServiceAccount",**account["metadata"]}
assert binding["roleRef"]["name"] == role["metadata"]["name"]
assert role["metadata"]["namespace"] == binding["metadata"]["namespace"]
assert rule == {"apiGroups":["apps"],"resources":["deployments"],
                "resourceNames":["planner"],"verbs":["get"]}
def grants(ns,verb,resource,name):
    return (ns == binding["metadata"]["namespace"] and verb in rule["verbs"]
            and resource in rule["resources"] and name in rule["resourceNames"])
tests = [("default","get","deployments","planner"),
         ("default","get","deployments","other"),
         ("default","list","deployments",""),
         ("default","update","deployments","planner"),
         ("other","get","deployments","planner")]
assert [grants(*args) for args in tests] == [True,False,False,False,False]
print("one named read, four requests outside this grant")
