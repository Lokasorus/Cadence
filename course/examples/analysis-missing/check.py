from study import extract
from clean import clean, weekly

data = extract()
from copy import deepcopy
from statistics import mean
rows, issues = clean(data)
values = [r["seconds"] for r in rows if r["week"]==2]
assert len(values)==5 and sum(values)==2281
print("observed",mean(values),"filled",round(mean(values+[0]),2))
print(sorted(issues))
assert sum(r["seconds"]==300 for r in rows)==2
for t in [None,0,299,300]:
    copy = deepcopy(data)
    copy["events"][9]["seconds"] = t
    valid,_ = clean(copy)
    print(t,len(valid),sorted(weekly(copy)[1]))
    assert len(weekly(copy)[1]) == (5 if t==300 else 4)

conflict = deepcopy(data)
conflict["events"].append(dict(data["events"][0],seconds=0))
try:
    clean(conflict)
except ValueError as e:
    print(e)
else:
    raise AssertionError("ambiguous delivery accepted")
