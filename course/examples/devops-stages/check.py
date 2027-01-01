from dockerfile_parse import DockerfileParser
import shutil, tempfile, subprocess
from pathlib import Path
steps = DockerfileParser(path=".").structure
assert sum(s["instruction"]=="FROM" for s in steps) == 2
assert "--from=generate /work/index.json ./" in [s["value"] for s in steps]
subprocess.run(["node","generate.mjs"],check=True)
with tempfile.TemporaryDirectory() as folder:
    for name in ["index.json","read.mjs"]:
        shutil.copy(name,folder)
    def run():
        return subprocess.run(["node","read.mjs"],cwd=folder,
                              capture_output=True,text=True,timeout=5)
    assert run().stdout.strip() == '["Flex","Grid"]'
    print(run().stdout.strip())
    path = Path(folder,"index.json")
    path.write_text("[]")
    assert run().stdout.strip() == "[]"
    path.write_text("{}")
    bad = run()
    assert bad.returncode and "invalid index" in bad.stderr
    print("object rejected")
