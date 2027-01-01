from bi import model,select,metrics

events,people,days = model()
import csv
with open("Activity.csv",encoding="utf-8",newline="") as f:
    saved = [dict(r,seconds=int(r["seconds"])) for r in csv.DictReader(f)]
expected = [(6,2400,3),(5,2281,4),(5,2109,2)]
def project(source):
    summary = []
    for d in days[::7]:
        n,s,q,a = metrics(select(source,people,days,d["day"]))
        summary.append((n,s,a))
    return summary
def reconcile(source,display):
    if len(source)!=len({r["eid"] for r in source}):
        return "duplicate"
    lookup = {r["eid"]:r for r in events}
    other = {r["eid"]:r for r in source}
    changed = sorted(k for k in lookup.keys()|other.keys() if lookup.get(k)!=other.get(k))
    if changed:
        return changed
    return "pass" if display==project(source)==expected else "visual mismatch"

print(reconcile(saved,expected))
broken = [dict(r) for r in saved]
broken[0]["seconds"],broken[8]["seconds"]=broken[8]["seconds"],broken[0]["seconds"]
assert metrics(broken)==metrics(saved)
print(reconcile(broken,expected),project(broken))
assert reconcile(broken,expected)==["E01","E09"]
wrong = [expected[0],(5,2281,5),expected[2]]
print(reconcile(saved,wrong))
assert reconcile(saved,wrong)=="visual mismatch"
assert reconcile(saved+saved[:1],expected)=="duplicate"
