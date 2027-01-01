from business import business

data = business()
from math import isclose
sales = data["sales"]
observed = sum(r["gross_cents"]-r["cost_cents"] for r in sales)
observed -= sum(r["cents"] for r in data["refunds"])
c = observed/100/len({r["customer"] for r in sales})
def value(c,r,d,horizon):
    if not 0<=r<=1 or d<0 or type(horizon)!=int or horizon<0:
        raise ValueError("invalid assumptions")
    return sum(c*r**(t-1)/(1+d)**t for t in range(1,horizon+1))
for r in [.6,.8,.9]:
    v = value(c,r,.01,6)
    print(f"retention {r:.0%} value {v:.2f} after acquisition {v-50:.2f}")
assert c==16.5 and isclose(value(c,1,0,6),99)
assert value(c,0,0,6)==c and value(c,.8,0,0)==0
try:
    value(c,1.2,0,6)
except ValueError as e:
    print(e)
else:
    raise AssertionError("probability above one")
