from activity import export
import csv

rows = export('.')
from collections import defaultdict,Counter
with open("learners.csv",encoding="utf-8",newline="") as f:
    learners = list(csv.DictReader(f))
def index(records):
    result = defaultdict(list)
    for r in records:
        result[r["uid"]].append(r["device"])
    return result
def lookup(key,table):
    hits = table.get(key,[])
    if len(hits)>1:
        return "duplicate"
    return hits[0] if hits else "unmatched"

devices = index(learners)
enriched = [lookup(r["uid"],devices) for r in rows]
print(sorted(Counter(enriched).items()))
assert enriched[2]==enriched[5]=="desktop"
assert set(enriched)=={"desktop","mobile"}
broken = index(learners+[dict(learners[1],device="mobile")])
print(lookup("L2",broken),lookup("L9",devices))
assert lookup("L2",broken)=="duplicate"
assert lookup("L9",devices)=="unmatched"
