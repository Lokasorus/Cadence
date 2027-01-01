from activity import export
import csv

rows = export('.')
from statistics import mean
def pivot(records):
    groups = {}
    for r in records:
        groups.setdefault(r["week"],[]).append(r["seconds"])
    return [(w,len(x),sum(x),mean(x)) for w,x in sorted(groups.items())]
summary = pivot(rows)
for w,n,s,m in summary:
    print(w,n,s,m,f"{s/60:.2f}")
weighted = sum(r[2] for r in summary)/sum(r[1] for r in summary)
naive = mean(r[3] for r in summary)
print("overall",weighted,"equal weeks",naive)
assert (weighted,naive)==(424.375,426)
assert pivot(rows+[dict(rows[-1],eid="E21",seconds=60)])[-1][2]==2169
