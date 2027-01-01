import hashlib, json, subprocess, sys, tempfile
from fractions import Fraction
from pathlib import Path

def digest(data):
    return hashlib.sha256(data).hexdigest()

def trial(sample,record,approved=True,tamper=False):
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        artifacts = root/"artifacts"
        artifacts.mkdir()
        def store(name):
            data = Path(name).read_bytes()
            key = digest(data)
            (artifacts/key).write_bytes(data)
            return key
        old, new = store("old.py"),store("new.py")
        route = root/"route.json"
        journal = root/"events.jsonl"
        def switch(primary,percent,reason):
            state = dict(primary=primary,candidate=new,percent=percent,reason=reason)
            with journal.open("a") as f:
                print(json.dumps(state),file=f)
            pending = root/"next.json"
            pending.write_text(json.dumps(state))
            pending.replace(route)
        def serves(key):
            file = artifacts/key
            if digest(file.read_bytes()) != key:
                return False
            p = subprocess.run([sys.executable,str(file),json.dumps(record)],
                               capture_output=True,text=True,timeout=5)
            return p.returncode == 0 and p.stdout.strip() == "Grid"
        switch(old,0,"baseline")
        if tamper:
            (artifacts/new).write_text("changed")
        if not approved or not serves(new) or not serves(old):
            assert json.loads(route.read_text())["primary"] == old
            return "blocked"
        switch(old,5,"canary")
        errors,total = sample
        valid = total >= 1000 and 0 <= errors <= total
        if not valid or 100*(Fraction(errors,total)-Fraction(95,19000)) >= 1:
            switch(old,0,"reversal")
            expected = old
        else:
            switch(new,100,"promoted")
            expected = new
        final = json.loads(route.read_text())
        assert final["primary"] == expected and serves(expected)
        assert len(journal.read_text().splitlines()) == 3
        return final["reason"]

both = dict(title="Grid",label="Grid")
for sample,want in [((20,1000),"reversal"),((6,1000),"promoted"),
                    ((0,0),"reversal"),((15,1000),"reversal")]:
    result = trial(sample,both)
    assert result == want
    print(sample,result)
assert trial((6,1000),{"label":"Grid"}) == "blocked"
assert trial((6,1000),both,approved=False) == "blocked"
assert trial((6,1000),both,tamper=True) == "blocked"
print("incompatible fallback, absent approval and changed bytes blocked")
