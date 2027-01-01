from study import extract
from clean import clean, weekly

data = extract()
from fractions import Fraction
def triage(prior,current,issues):
    if not prior:
        return "review baseline"
    loss = Fraction(prior-current,prior)
    risk = any(reason in {"missing","range","orphan"} for _,reason in issues)
    return "review timers" if loss>=Fraction(1,4) and risk else "review behavior"

def assess(d):
    rows,issues = clean(d)
    evidence = len(d["events"]),len(rows),sum(r["seconds"] for r in rows)
    if evidence!=(21,16,6790) or len({r["eid"] for r in rows})!=16:
        return "hold report"
    _,a,b = weekly(d)
    return triage(len(a),len(b),issues)
print(assess(data))
assert assess(data)=="review timers"
assert triage(4,3,[("E10","missing")])=="review timers"
assert triage(4,3,[])=="review behavior"
assert triage(0,1,[])=="review baseline"
data["events"].pop()
print(assess(data))
assert assess(data)=="hold report"
