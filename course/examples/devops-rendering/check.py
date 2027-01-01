from pathlib import Path
import subprocess, yaml
import os
cache = Path(os.getenv("CADENCE_SCHEMA_CACHE",".schema-cache"))
cache.mkdir(parents=True,exist_ok=True)
def validate(raw):
    return subprocess.run(["kubeconform","-cache",str(cache),"-strict","-kubernetes-version","1.35.0",
                           "-summary"],input=raw,text=True,capture_output=True,timeout=45)

def render(*cmd):
    text = subprocess.check_output(cmd,text=True,timeout=20)
    result = validate(text)
    assert result.returncode == 0, result.stdout + result.stderr
    obj, = yaml.safe_load_all(text)
    assert obj["kind"] == "Deployment" and obj["metadata"]["name"] == "planner"
    return obj
subprocess.run(["helm","lint","chart"],check=True,capture_output=True,timeout=20)
helm = render("helm","template","planner","chart","-f","stage.yaml")
overlay = render("kubectl","kustomize","overlay")
default = render("helm","template","planner","chart")
assert helm == overlay
assert helm["spec"]["replicas"] == 3
assert default["spec"]["replicas"] == 2
print("staging agrees at 3")
print("omitted override yields",default["spec"]["replicas"])
