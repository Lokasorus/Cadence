from fractions import Fraction
from study import extract
old = {"mobile":(72,80),"desktop":(2,20)}
new = {"mobile":(19,20),"desktop":(29,80)}
assert set(old)=={r["device"] for r in extract()["learners"]}
def standard(weights,outcomes):
    if weights.keys()!=outcomes.keys() or any(n<=0 or not 0<=k<=n
        for group in [weights,outcomes] for k,n in group.values()):
        raise ValueError("check strata")
    total = sum(n for k,n in weights.values())
    return sum(Fraction(n,total)*Fraction(*outcomes[key])
               for key,(k,n) in weights.items())
baseline = standard(old,old)
fixed = standard(old,new)
current = standard(new,new)
print([f"{float(v):.2%}" for v in (baseline,fixed,current)])
print("points",float(100*(fixed-baseline)),float(100*(current-fixed)))
assert fixed==Fraction(333,400) and current-baseline==Fraction(-26,100)
try:
    standard(old,dict(new,desktop=(0,0)))
except ValueError as e:
    print(e)
else:
    raise AssertionError("empty segment")
