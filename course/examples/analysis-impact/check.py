from trial import trial,counts
from effects import difference
def lift(delta,base):
    return delta/base if base>0 else None

rows = trial()
(x,n),_ = counts(rows,"activated")
d,lo,hi = difference(rows,"activated")
print(f"absolute {100*d:.2f} pp relative {lift(d,x/n):.2%}")
print("per 10000",[round(v*10000) for v in [d,lo,hi]])
assert 0<lo<.03<d<hi
assert lift(.04,0) is None
for floor in [.005,.03,.08]:
    result = "clear" if lo>floor else "below" if hi<floor else "uncertain"
    print(f"{floor:.1%}",result)
try:
    difference(rows,"activated",alpha=1)
except ValueError as e:
    print(e)
else:
    raise AssertionError("invalid confidence level")
