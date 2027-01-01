from activity import export
import csv

rows = export('.')
def review(batch,expected,seconds,limit=300):
    ok = (0<len(batch)<=1000 and
          len({r["eid"] for r in batch})==len(batch)==expected and
          sum(r["seconds"] for r in batch)==seconds)
    report = []
    for week in [1,2,3]:
        hits = [r["uid"] for r in batch if r["week"]==week and r["seconds"]>=limit]
        report.append((len(hits),len(set(hits))))
    return ("ready" if ok else "hold"),report

extra = dict(eid="E21",sid="S19",uid="L4",started="2026-05-23T12:00:00Z",week=3,seconds=300)
for batch,n,s in [(rows,16,6790),(rows+rows[:1],16,6790),
                  (rows+[extra],16,6790),(rows+[extra],17,7090)]:
    print(*review(batch,n,s))
assert review(rows,16,6790)==("ready",[(4,3),(5,4),(3,2)])
assert review(rows+rows[:1],17,7390)[0]=="hold"
assert review(rows+[extra],17,7090)[1][-1]==(4,3)
assert review(rows,16,6790,901)[1]==[(0,0)]*3
