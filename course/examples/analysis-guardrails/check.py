from collections import Counter
from trial import trial,counts
from effects import difference
rows = trial()
for arm in ["A","B"]:
    joint = Counter((r["activated"],r["error"]) for r in rows if r["arm"]==arm)
    assert sum(joint.values())==2000
    print(arm,"clean",joint[1,0],"both",joint[1,1],"error alone",joint[0,1])
    assert joint[1,0]+joint[1,1]==(820 if arm=="A" else 900)
def verdict(benefit_lower,harm_upper):
    return "expand" if benefit_lower>.03 and harm_upper<.01 else "defer"
_,low,_ = difference(rows,"activated")
_,_,high = difference(rows,"error")
print(f"benefit floor {low:.2%} error ceiling {high:.2%}",verdict(low,high))
assert verdict(low,high)=="defer" and verdict(.031,.009)=="expand"
assert verdict(.03,.009)=="defer" and verdict(.031,.01)=="defer"
try:
    counts(rows+[rows[0]],"error")
except ValueError as e:
    print(e)
else:
    raise AssertionError("repeat accepted")
