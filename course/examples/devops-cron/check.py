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
import sqlite3
from contextlib import closing
schedule = docs[0]["spec"]
job = schedule["jobTemplate"]["spec"]
assert schedule["suspend"] and schedule["concurrencyPolicy"] == "Forbid"
assert job["backoffLimit"] == 2 and job["activeDeadlineSeconds"] == 180
worker = job["template"]["spec"]["containers"][0]
key = subprocess.check_output(worker["command"]+worker["args"],text=True).strip()
assert key == "report-2026-05-06"
with closing(sqlite3.connect(":memory:")) as db:
    db.execute("CREATE TABLE reports(day TEXT PRIMARY KEY, count INTEGER)")
    def publish(day,lose=False):
        with db:
            cursor = db.execute("INSERT INTO reports VALUES (?,4) ON CONFLICT(day) DO NOTHING",(day,))
        if lose:
            raise ConnectionError("after commit")
        return cursor.rowcount
    try:
        publish(key,True)
    except ConnectionError:
        print("lost acknowledgement")
    assert publish(key) == 0
    assert publish("report-2026-05-07") == 1
    assert db.execute("SELECT COUNT(*) FROM reports").fetchone()[0] == 2
    print("two days, two reports")
