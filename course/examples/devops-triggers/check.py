import subprocess, yaml
from pathlib import Path
path = Path(".github/workflows/check.yml")
def lint(text):
    return subprocess.run(["actionlint","-no-color","-shellcheck=",
        "-pyflakes=","-"],input=text,text=True,capture_output=True,timeout=15)
source = path.read_text(encoding="utf8")
report = lint(source)
assert report.returncode == 0, report.stdout + report.stderr
flow = yaml.safe_load(source)
jobs = flow["jobs"]
events = flow["on"]
def selected(event, branch, activity):
    policy = events.get(event)
    return bool(policy and branch in policy["branches"] and
                ("types" not in policy or activity in policy["types"]))

cases = [("push","feature",""),("pull_request","main","opened"),
         ("pull_request","main","synchronize"),
         ("pull_request","main","closed"),
         ("pull_request","release","opened"),("push","main","")]
result = [selected(*case) for case in cases]
assert result == [False,True,True,False,False,True]
assert not selected("schedule","main","")
print("selected", [i+1 for i,ok in enumerate(result) if ok])
bad = source.replace("pull_request:","pull_requst:")
assert lint(bad).returncode != 0
print("unknown trigger rejected")
