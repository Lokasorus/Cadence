from activity import export
import csv

rows = export('.')
from copy import deepcopy
from study import extract
from clean import weekly
from itertools import product
with open("activity.csv",encoding="utf-8",newline="") as f:
    reader = csv.DictReader(f)
    assert reader.fieldnames==["eid","sid","uid","started","week","seconds"]
    saved = [dict(r,week=int(r["week"]),seconds=int(r["seconds"])) for r in reader]
assert saved==rows
print(saved[8])
for w in [1,2,3]:
    block = [r for r in saved if r["week"]==w]
    users = {r["uid"] for r in block if r["seconds"]>=300}
    assert users==weekly(extract())[w-1]
    print(w,len(block),sum(r["seconds"] for r in block),sorted(users))

deltas = []
for a,b in product([0,300],repeat=2):
    d = extract()
    d["events"][9]["seconds"] = a
    d["events"][15]["seconds"] = b
    _,prior,current = weekly(d)
    deltas.append(len(current)-len(prior))
print("change",min(deltas),max(deltas))
assert sorted(deltas)==[-3,-2,-2,-1]
broken = deepcopy(rows)
broken[-1]["seconds"]="299"
assert broken!=saved
