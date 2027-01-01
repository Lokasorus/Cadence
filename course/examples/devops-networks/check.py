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
from urllib.parse import urlsplit
services = model["services"]
port = services["api"]["ports"][0]
assert port["host_ip"] == "127.0.0.1"
assert (str(port["published"]), port["target"]) == ("18080",8080)
assert not services["client"].get("ports")
def reaches(url):
    target = urlsplit(url)
    return (target.hostname == "api" and target.port == port["target"]
            and target.path == "/ready" and target.scheme == "http")
assert reaches(services["client"]["environment"]["DEST"])
assert not reaches("http://localhost:18080/ready")
assert not reaches("http://api:18080/ready")
print("host",port["published"],"peer",port["target"])
