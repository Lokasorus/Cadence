from pathlib import Path
from study import extract
from pipeline import publish,current
root = Path("runs")
a = publish(extract(),root,"v1")
b = publish(extract(),root,"v2")
assert a["events"]==b["events"] and a["issues"]==b["issues"]
print(current(root)["version"],b["counts"])
broken = extract()
broken["events"].pop(1)
try:
    publish(broken,root,"v3")
except ValueError as e:
    print("hold",e)
else:
    raise AssertionError("incomplete extract")
assert (root/"v3/raw.json").exists()
assert current(root)==b
try:
    publish(extract(),root,"v2")
except FileExistsError:
    print("version protected")
else:
    raise AssertionError("existing version reused")
