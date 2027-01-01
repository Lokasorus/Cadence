from study import extract
import json

def inspect(e, sessions):
    if not isinstance(e, dict) or set(e) != {"eid","sid","kind","seconds"}:
        return "keys"
    if any(type(e[k]) is not str or not e[k].strip() for k in ("eid","sid")):
        return "id"
    if e["kind"] not in ("open","study"):
        return "kind"
    t = e["seconds"]
    if t is not None and (type(t) is not int or not 0 <= t <= 7200):
        return "duration"
    if e["kind"] == "open" and t != 0:
        return "opening"
    return "ok" if e["sid"] in sessions else "orphan"

d = extract()
ids = {s["sid"] for s in d["sessions"]}
errors = [(e["eid"],inspect(e,ids)) for e in d["events"] if inspect(e,ids)!="ok"]
print(errors)
assert errors == [("E16","duration"),("E20","orphan")]
sample = json.loads(json.dumps(d["events"][1]))
for t in [300,None,0,True,300000]:
    print(repr(t),inspect(dict(sample,seconds=t),ids))
del sample["seconds"]
assert inspect(sample,ids)=="keys"
