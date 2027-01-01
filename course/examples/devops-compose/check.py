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
for f in ["api.mjs","web.mjs"]:
    subprocess.run(["node","--check",f],check=True)
def contract(s):
    for caller,dep in [("web","api"),("api","db")]:
        assert set(s[caller]["networks"]) & set(s[dep]["networks"])
        assert s[caller]["depends_on"][dep]["condition"] == "service_healthy"
        assert s[dep]["healthcheck"]["test"][0] == "CMD"
    assert set(s["web"]["networks"]).isdisjoint(s["db"]["networks"])
    assert [k for k,v in s.items() if v.get("ports")] == ["web"]
contract(model["services"])
print("web to api to db, two readiness gates")
raw["services"]["api"]["depends_on"]["db"]["condition"] = "service_started"
try:
    contract(render(raw)["services"])
except AssertionError:
    print("early start detected")
else:
    raise AssertionError("missing gate")
