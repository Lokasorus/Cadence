from trial import trial,counts
from effects import difference
assigned = trial()
roster = {r["uid"]:r["arm"] for r in assigned}
def review(rows):
    if len(rows)!=len(roster) or {r["uid"]:r["arm"] for r in rows}!=roster:
        raise ValueError("assignment mismatch")
    outcomes = {}
    for metric in ["activated","error"]:
        pairs = counts(rows,metric)
        if [n for k,n in pairs]!=[2000,2000]:
            raise ValueError("allocation")
        d,lo,hi = difference(rows,metric)
        outcomes[metric] = (d,lo,hi)
        print(metric,pairs,f"{100*d:.2f} pp [{100*lo:.2f}, {100*hi:.2f}]")
    return "expand" if outcomes["activated"][1]>.03 and outcomes["error"][2]<.01 else "hold"

decision = review(assigned)
print("decision",decision)
assert decision=="hold"
for broken in [assigned[:-1],assigned[:-1]+assigned[:1],
               [dict(assigned[0],activated=None)]+assigned[1:]]:
    try:
        review(broken)
    except ValueError as e:
        print(e)
    else:
        raise AssertionError("invalid experiment")
