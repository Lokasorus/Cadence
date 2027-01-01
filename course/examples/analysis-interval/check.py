from math import sqrt
from scipy.stats import binomtest,norm
from trial import trial,counts

def interval(k,n):
    if not 0<=k<=n or n==0:
        raise ValueError("invalid sample")
    p = k/n
    se = sqrt(p*(1-p)/n)
    z = norm.ppf(.975)
    limits = binomtest(k,n).proportion_ci(confidence_level=.95,method="wilson")
    print(k,n,f"SE {se:.4f}",f"normal {p-z*se:.4f} {p+z*se:.4f}",
          f"Wilson {limits.low:.4f} {limits.high:.4f}")
    return limits
a,_ = counts(trial(),"activated")
ci = interval(*a)
assert ci.low<.41<ci.high
assert interval(0,10).high>.25
try:
    interval(0,0)
except ValueError as e:
    print(e)
else:
    raise AssertionError("undefined estimate")
