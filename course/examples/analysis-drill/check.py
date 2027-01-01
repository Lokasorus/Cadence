from bi import model,select,metrics

events,people,days = model()
week = "2026-05-11"
full = select(events,people,days,week)
detail = select(events,people,days,week,"desktop")
print("week",metrics(full),"selection",metrics(detail))
print([r["eid"] for r in detail])
assert metrics(full)==(5,2281,5,4)
assert metrics(detail)==(3,1321,3,2)
daily = [(d["day"],metrics([r for r in detail if r["day"]==d["day"]])[-1])
         for d in days if d["monday"]==week]
print([d for d,n in daily if n])
assert sum(n for d,n in daily)==3
assert len(select(events,people,days,None,"desktop"))==6
