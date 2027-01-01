from study import extract
from clean import clean, weekly

data = extract()
from collections import Counter
raw = data["events"]
rows,issues = clean(data)
skip = {10:"missing",16:"range",19:"duplicate",20:"other",21:"orphan"}
expected = [e for i,e in enumerate(raw,1) if i not in skip]
omitted = [raw[i-1] for i in skip]
assert Counter(issues)==Counter((raw[i-1]["eid"],r) for i,r in skip.items())
def known(seq):
    return sum(e["seconds"] for e in seq if e["seconds"] is not None)

def audit(result):
    assert len(result)+len(issues)==len(raw)
    assert known(result)+known(omitted)==known(raw)
    owners = {s["sid"]:s["uid"] for s in data["sessions"]}
    def signature(e):
        return e["eid"],e["sid"],e["kind"],e["seconds"]
    assert Counter(map(signature,result))==Counter(map(signature,expected)), "event mismatch"
    assert all(owners[e["sid"]]==e["uid"] for e in result), "wrong owner"

audit(rows)
print(len(raw),known(raw),known(omitted),known(rows))
bad = [rows[1] if r["eid"]=="E09" else r for r in rows]
print("corrupt totals",len(bad),known(bad))
try:
    audit(bad)
except AssertionError as e:
    print(e)
else:
    raise AssertionError("substitution missed")
