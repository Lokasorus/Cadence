from study import extract
from clean import clean, weekly

data = extract()
from datetime import date,timedelta
from study import END
rows,_ = clean(data)
def stages(user,stop):
    start = date.fromisoformat(user["joined"])
    end = start+timedelta(days=7)
    if end>stop:
        return None
    def inside(r):
        return r["uid"]==user["uid"] and start<=date.fromisoformat(r["started"][:10])<end
    opened = any(inside(s) for s in data["sessions"])
    days = {r["started"][:10] for r in rows if inside(r) and r["seconds"]>=300}
    assert not days or opened
    return 1+int(opened)+int(bool(days))+int(len(days)>=2)
scores = {u["uid"]:stages(u,END.date()) for u in data["learners"]}
print(scores)
steps = [sum(v>=k for v in scores.values()) for k in range(1,5)]
print(steps)
assert steps==[6,6,5,2]
assert stages(data["learners"][-1],END.date()-timedelta(days=1)) is None
