from math import sqrt,isclose
from scipy.stats import norm
from trial import trial,counts
def compare(a,b):
    x,n = a
    y,m = b
    if not (0<=x<=n and 0<=y<=m and min(n,m)>0):
        raise ValueError("invalid counts")
    p = (x+y)/(n+m)
    if min(n*p,m*p,n*(1-p),m*(1-p))<10:
        raise ValueError("review sparse counts")
    se = sqrt(p*(1-p)*(1/n+1/m))
    z = (y/m-x/n)/se
    return z,float(2*norm.sf(abs(z)))
a,b = counts(trial(),"activated")
z,p = compare(a,b)
print(f"z {z:.4f} p {p:.6f}")
print("reject at .05",p<.05,"at .01",p<.01)
assert isclose(compare(b,a)[1],p) and compare(a,a)[1]==1
try:
    compare((0,5),(1,5))
except ValueError as e:
    print(e)
else:
    raise AssertionError("sparse comparison accepted")
