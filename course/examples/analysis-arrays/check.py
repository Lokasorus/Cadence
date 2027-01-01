from activity import export
import csv

rows = export('.')
def select(week,minimum):
    hits = [r["uid"] for r in rows if r["week"]==week and r["seconds"]>=minimum]
    return hits,sorted(set(hits))
for limit in [300,601,901]:
    hits,users = select(2,limit)
    print(limit,hits,users,len(users))
assert select(2,300)[1]==["L1","L2","L3","L5"]
assert select(2,601)[1]==["L5"]
assert select(2,901)[1]==[]
first = {}
for r in rows:
    if r["week"]==2:
        first.setdefault(r["uid"],r["seconds"])
assert [u for u,t in first.items() if t>=601]==[]
