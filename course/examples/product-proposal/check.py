from resume import observations,resumed

rows = observations()
budget = {"design":1,"prototype":2,"sessions":1,"review":1}
def gate(work,*,harm=False,fallback=True,unassisted=True):
    if harm:
        return "stop"
    if any(v<=0 for v in work.values()) or set(work)!=set(budget) or sum(work.values())>5:
        return "rescope"
    if not (fallback and unassisted):
        return "revise"
    return "review larger study"

base = [r for r in rows if r["intent"]=="continue"]
print("misses",sum(not resumed(r) for r in base),"of",len(base))
print(sum(budget.values()),gate(budget))
print(gate(dict(budget,cloud=2)),gate(budget,fallback=False),gate(budget,harm=True))
assert gate(dict(budget,prototype=3))=="rescope"
assert gate(budget,harm=True,unassisted=False)=="stop"
