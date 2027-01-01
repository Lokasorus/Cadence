from pathlib import Path
import subprocess, yaml
import os
cache = Path(os.getenv("CADENCE_SCHEMA_CACHE",".schema-cache"))
cache.mkdir(parents=True,exist_ok=True)
def validate(raw):
    return subprocess.run(["kubeconform","-cache",str(cache),"-strict","-kubernetes-version","1.35.0",
                           "-summary"],input=raw,text=True,capture_output=True,timeout=45)
source = Path("lab.yaml").read_text(encoding="utf8")
report = validate(source)
assert report.returncode == 0, report.stdout + report.stderr
docs = list(yaml.safe_load_all(source))
import copy, json, http.client
def candidate(name):
    obj = copy.deepcopy(docs[0])
    for op in json.loads(Path(name).read_text()):
        assert op["op"] == "replace"
        parts = op["path"].strip("/").split("/")
        ref = obj
        for key in parts[:-1]:
            ref = ref[int(key)] if isinstance(ref,list) else ref[key]
        assert parts[-1] in ref
        ref[parts[-1]] = op["value"]
    assert validate(yaml.safe_dump(obj)).returncode == 0
    return obj["spec"]["template"]["spec"]["containers"][0]

for file,want in [("broken.json",404),("fixed.json",200)]:
    c = candidate(file)
    cmd = c["command"]+c["args"]+["local"]
    p = subprocess.Popen(cmd,stdout=subprocess.PIPE,text=True,
                         env=dict(os.environ,RELEASE=c["env"][0]["value"]))
    try:
        port = int(p.stdout.readline())
        for test,expected in [("livenessProbe",200),("readinessProbe",want)]:
            probe = c[test]["httpGet"]
            assert probe["port"] == 8080
            conn = http.client.HTTPConnection("127.0.0.1",port,timeout=3)
            try:
                conn.request("GET",probe["path"])
                r = conn.getresponse()
                assert r.status == expected
                assert r.read() == (b"second" if expected==200 else b"unknown")
                print(file,probe["path"],r.status)
            finally:
                conn.close()
    finally:
        p.terminate()
        p.wait(timeout=5)
        p.stdout.close()
