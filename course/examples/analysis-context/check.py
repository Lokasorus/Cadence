from bi import model,select,metrics

events,people,days = model()
def active(week,device=None,cut=0):
    rows = select(events,people,days,week,device)
    return {r["uid"] for r in rows if r["seconds"]>=max(300,cut)}
def share(week,device,cut=0):
    denominator = active(week,None,cut)
    return len(active(week,device,cut))/len(denominator) if denominator else None
week = "2026-05-04"
print(sorted(active(week,"desktop")),sorted(active(week)))
for d in days[::7]:
    w = d["day"]
    print(w,f"{share(w,'desktop'):.2%}",f"{share(w,'mobile'):.2%}")
assert share(week,"desktop")==1/3 and len(active(None))==6
assert share(week,"desktop",600)==0
assert share(week,"desktop",901) is None
