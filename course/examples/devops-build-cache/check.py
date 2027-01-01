import json, shutil, subprocess
from pathlib import Path
from dockerfile_parse import DockerfileParser
steps = DockerfileParser(path=".").structure
ops = [s["instruction"] for s in steps]
assert ops[2:6] == ["COPY","COPY","RUN","COPY"]
assert steps[5]["value"].split()[0] == "main.mjs"
npm = shutil.which("npm")
def install(*args):
    return subprocess.run([npm,*args,"--offline","--ignore-scripts"],
                          capture_output=True,text=True,timeout=25)

assert install("install","--package-lock-only").returncode == 0
assert install("ci").returncode == 0
source = Path("main.mjs")
package = Path("package.json")
before, original = source.read_bytes(), package.read_bytes()
try:
    for title in ["Grid","Flex"]:
        source.write_bytes(before.replace(b"Grid",title.encode()))
        out = subprocess.check_output(["node","main.mjs"],text=True).strip()
        assert out == "Study " + title
        print(out)
    changed = json.loads(original)
    changed["dependencies"]["prefix"] = "2.0.0"
    package.write_text(json.dumps(changed))
    failed = install("ci")
    assert failed.returncode != 0
    print("inconsistent dependency rejected")
finally:
    source.write_bytes(before)
    package.write_bytes(original)
