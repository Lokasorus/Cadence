from study import extract
from business import business
from clean import clean, weekly
from fractions import Fraction

data = extract()
assert extract() == data
print("study", {k:len(v) for k,v in data.items()})
print("business", {k:len(v) for k,v in business().items()})
rows,issues = clean(data)
assert len(rows)+len(issues) == len(data["events"])
print("valid",len(rows),"qualifying",sum(r["seconds"]>=300 for r in rows))
groups = weekly(data)
for week,ids in enumerate(groups,1):
    print(week,sorted(ids))
assert list(map(len,groups)) == [3,4,2]

def triage(previous,current,flags):
    if previous == 0:
        return "no baseline"
    change = Fraction(current-previous,previous)
    if change <= -Fraction(1,4):
        return "audit measurement" if flags else "investigate behavior"
    return "monitor"

flags = [key for key,why in issues if why in {"range","missing"}]
assert set(flags) == {"E10","E16"}
answer = triage(len(groups[1]),len(groups[2]),flags)
assert answer == "audit measurement"
assert triage(0,2,[]) == "no baseline"
assert triage(4,3,[]) == "investigate behavior"
print(answer)
