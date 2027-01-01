import json, shutil, subprocess, tempfile
from pathlib import Path
from dockerfile_parse import DockerfileParser

steps = DockerfileParser(path="packaging").structure
copy = next(s["value"] for s in steps if s["instruction"]=="COPY")
*names, destination = copy.split()
assert destination == "./"
assert "scratch/" in Path(".dockerignore").read_text().splitlines()
assert not any((Path("packaging") / n).exists() for n in names)
print("missing from packaging", len(names))
with tempfile.TemporaryDirectory() as d:
    for name in names:
        assert Path(name).parts[0] == "src"
        shutil.copy(name,d)
    assert sorted(p.name for p in Path(d).iterdir()) == ["label.txt","show.mjs"]
    cmd = json.loads(steps[-1]["value"])
    out = subprocess.check_output(cmd,cwd=d,text=True,timeout=5).strip()
    assert out == "Planner lab"
    print(out)
    Path(d,"label.txt").unlink()
    bad = subprocess.run(cmd,cwd=d,capture_output=True,text=True,timeout=5)
    assert bad.returncode != 0 and "ENOENT" in bad.stderr
    print("missing runtime label detected")
