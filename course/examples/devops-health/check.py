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
from http.server import HTTPServer, BaseHTTPRequestHandler
from threading import Thread
probe = model["services"]["api"]["healthcheck"]["test"]
assert probe[:3] == ["CMD","node","-e"]
class Fixture(BaseHTTPRequestHandler):
    def log_message(self,*args):
        pass
    def do_GET(self):
        self.send_response(state if self.path == "/ready" else 404)
        self.end_headers()
with HTTPServer(("127.0.0.1",0),Fixture) as server:
    thread = Thread(target=server.serve_forever)
    thread.start()
    try:
        command = probe[3].replace(":8080/",f":{server.server_port}/")
        for state, expected in [(503,1),(200,0),(404,1)]:
            result = subprocess.run(["node","-e",command],timeout=5)
            assert result.returncode == expected
            print(state,expected)
    finally:
        server.shutdown()
        thread.join()
