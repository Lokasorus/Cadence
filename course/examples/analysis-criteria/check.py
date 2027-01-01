from activity import export
import csv

rows = export('.')
def totals(w,limit):
    subset = [r for r in rows if r["week"]==w and r["seconds"]>=limit]
    sec = sum(r["seconds"] for r in subset)
    return len(subset),sec,len({r["uid"] for r in subset})
result = [totals(w,300) for w in [1,2,3]]
for n,sec,users in result:
    print(n,sec,f"{sec/60:.2f}",users)
assert result==[(4,2220,3),(5,2281,4),(3,1570,2)]
assert totals(4,300)==(0,0,0)
print("strict cutoff",totals(1,301))
assert sum(t[1] for t in result)==6071
assert sum(r["seconds"] for r in rows if r["seconds"]<300)==719
