import json, shutil, subprocess, yaml
from pathlib import Path
raw = yaml.safe_load(Path("compose.yaml").read_text())
cli = ["docker-compose"] if shutil.which("docker-compose") else ["docker","compose"]
def render(doc):
    result = subprocess.run(cli + ["-p","plannerlab","-f","-","config","--format","json"],
        input=yaml.safe_dump(doc), capture_output=True, text=True, timeout=20)
    assert result.returncode == 0, result.stderr
    return json.loads(result.stdout)
model = render(raw)
def mount(service):
    entries = model["services"][service]["volumes"]
    return next(v for v in entries if v["target"] == "/data")
w, r = mount("writer"), mount("reader")
assert w["type"] == r["type"] == "volume"
assert r["source"] == w["source"] == "records"
assert r["read_only"] and not w.get("read_only",False)
print("storage", model["volumes"]["records"]["name"])
raw["services"]["reader"]["volumes"][1] = "other:/data:ro"
raw["volumes"]["other"] = {}
model = render(raw)
assert mount("reader")["source"] != mount("writer")["source"]
print("different volume detected")
