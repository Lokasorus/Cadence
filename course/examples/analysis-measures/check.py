from bi import model,select,metrics

events,people,days = model()
block = select(events,people,days,"2026-05-04")
def band(r):
    return "Qualifying" if r["seconds"]>=300 else "Short"
for choice in [None,"Qualifying","Short"]:
    subset = [r for r in block if choice is None or band(r)==choice]
    n,s,_,a = metrics(subset)
    print(choice,n,s/60,a)
assert metrics(block)==(6,2400,4,3)
assert metrics(events)[-1]==6
weekly = [metrics(select(events,people,days,d["day"]))[-1] for d in days[::7]]
print("weekly",weekly,"sum",sum(weekly))
assert sum(weekly)==9
assert metrics([])[-1]==0
