import json, shutil, subprocess, tempfile
from pathlib import Path
from dockerfile_parse import DockerfileParser
recipe = DockerfileParser(path=".").structure
assert [s["instruction"] for s in recipe] == ["FROM","WORKDIR","COPY","USER","CMD"]
cmd = json.loads(recipe[-1]["value"])
assert cmd == ["node","counter.mjs"]
with tempfile.TemporaryDirectory() as d:
    for name, expected in [("A",1),("A",2),("B",1)]:
        dest = Path(d,name)
        dest.mkdir(exist_ok=True)
        shutil.copy("counter.mjs",dest)
        n = subprocess.check_output(cmd,cwd=dest,text=True,timeout=5)
        assert int(n) == expected
        print(name,int(n))
    (dest/"runs.txt").write_text("damaged")
    bad = subprocess.run(cmd,cwd=dest,text=True,capture_output=True,timeout=5)
    assert bad.returncode and "invalid count" in bad.stderr
    print("damaged counter rejected")
