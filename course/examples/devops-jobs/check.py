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
from graphlib import TopologicalSorter
def valid(graph):
    return set(graph["gate"].get("needs",[])) == {"catalogue","api"}
assert valid(jobs)
graph = {name:spec.get("needs",[]) for name,spec in jobs.items()}
cost = {"catalogue":40,"api":25,"gate":5}
end = {}
for name in TopologicalSorter(graph).static_order():
    end[name] = cost[name] + max((end[dep] for dep in graph[name]),default=0)
assert end["gate"] == 45
print("critical seconds",end["gate"],"runner seconds",sum(cost.values()))
partial = source.replace("[catalogue, api]","[catalogue]")
assert lint(partial).returncode == 0
assert not valid(yaml.safe_load(partial)["jobs"])
assert lint(source.replace("[catalogue, api]","[catalogue, missing]")).returncode
print("omitted and unknown prerequisites detected")
