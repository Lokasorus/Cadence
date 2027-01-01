from math import comb
from scipy.stats import binom
import numpy as np
from study import SEED
n,p = 10,.4
hand = sum(comb(n,k)*p**k*(1-p)**(n-k) for k in range(6,n+1))
tail = binom.sf(5,n,p)
print("exactly six",round(float(binom.pmf(6,n,p)),6))
print("six or more",round(hand,6))
assert np.isclose(hand,tail)
assert np.isclose(tail-binom.sf(6,n,p),binom.pmf(6,n,p))
rng = np.random.default_rng(SEED)
draws = rng.binomial(n,p,size=100000)
estimate = np.mean(draws>=6)
print("simulation",round(float(estimate),5))
assert abs(estimate-tail)<.01
assert binom.sf(5,n,0)==0 and binom.sf(5,n,1)==1
try:
    rng.choice(6,size=10,replace=False)
except ValueError:
    print("cannot select ten distinct people from six")
else:
    raise AssertionError("invalid sample")
