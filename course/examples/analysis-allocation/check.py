from collections import Counter
from scipy.stats import chisquare
from trial import trial
assigned = trial()
def roster(rows):
    by_id = {r["uid"]:r["arm"] for r in rows}
    if len(by_id)!=len(rows):
        raise ValueError("repeated account")
    return by_id
expected = roster(assigned)
assert Counter(expected.values())=={"A":2000,"B":2000}
remove = [k for k,v in expected.items() if v=="B"][:100]
lost = set(remove)
actual = roster([r for r in assigned if r["uid"] not in lost])
print("missing",len(expected.keys()-actual.keys()),sorted(Counter(actual.values()).items()))
assert expected.keys()-actual.keys()==lost
stat,p = chisquare([2100,1900],f_exp=[2000,2000])
print(f"independent assignment X2 {stat:.2f} p {p:.6f}")
assert stat==10 and p<.01
try:
    roster(assigned+assigned[:1])
except ValueError as e:
    print(e)
else:
    raise AssertionError("duplicate accepted")
