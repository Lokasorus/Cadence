from study import extract
from clean import clean, weekly

data = extract()
rows,_ = clean(data)
def describe(block):
    hits = [r for r in block if r["seconds"]>=300]
    active = {r["uid"] for r in hits}
    pairs = {(r["uid"],r["started"][:10]) for r in hits}
    seconds = sum(r["seconds"] for r in hits)
    n = len(active)
    return (n,len(pairs),len(pairs)/(7*n) if n else None,seconds/n if n else None)
for w in (1,2,3):
    n,d,ratio,depth = describe([r for r in rows if r["week"]==w])
    print(w,n,d,f"{ratio:.2%}",f"{depth:.2f}")
    assert n==len(weekly(data)[w-1]) and n<=d<=7*n
assert describe([])==(0,0,None,None)
assert describe(rows[:2])[:2]==(1,1)
