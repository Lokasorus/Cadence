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
cm, pod = docs
step = pod["spec"]["containers"][0]
store = {("configMapKeyRef",cm["metadata"]["name"]):cm["data"],
         ("secretKeyRef","planner-example"):{"marker":"public-fixture"}}
def resolve():
    values = {}
    for entry in step["env"]:
        (kind,ref), = entry["valueFrom"].items()
        values[entry["name"]] = store[kind,ref["name"]][ref["key"]]
    return values
def run(values):
    result = subprocess.run(step["command"]+step["args"],env=dict(os.environ,**values),
                            text=True,capture_output=True,timeout=5)
    assert "public-fixture" not in result.stdout + result.stderr
    return result
snapshot = resolve()
cm["data"]["page-size"] = "20"
assert run(snapshot).stdout.strip() == "rows 5"
assert run(resolve()).stdout.strip() == "rows 20"
print("existing 5, recreated 20")
cm["data"]["page-size"] = "0"
assert run(resolve()).returncode != 0
del store["secretKeyRef","planner-example"]["marker"]
try:
    resolve()
except KeyError:
    print("missing reference detected before launch")
else:
    raise AssertionError("missing key accepted")
