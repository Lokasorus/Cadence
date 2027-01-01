from dockerfile_parse import DockerfileParser
import json, subprocess, tempfile
from pathlib import Path
steps = DockerfileParser(path=".").structure
assert steps[-2]["instruction"] == "USER" and steps[-2]["value"] == "node"
assert "chown node:node /reports" in steps[-3]["value"]
cmd = json.loads(steps[-1]["value"])
assert cmd[-1] == "/reports"
with tempfile.TemporaryDirectory() as d:
    def run(path):
        return subprocess.run(cmd[:-1]+[str(path)],text=True,
                              capture_output=True,timeout=5)
    assert run(d).stdout.strip() == "2"
    assert json.loads(Path(d,"count.json").read_text()) == {"completed":2}
    print("report round trip",2)
    bad = run(Path(d,"missing"))
    assert bad.returncode and "ENOENT" in bad.stderr
    print("missing directory detected")
