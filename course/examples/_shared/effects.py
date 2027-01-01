"""Large-sample, two-sided unpooled interval for independent binary outcomes."""
from math import sqrt
from scipy.stats import norm
from trial import counts

def difference(records,metric,alpha=.05):
    if not 0 < alpha < 1:
        raise ValueError("invalid alpha")
    (x,n),(y,m) = counts(records,metric)
    if min(x,n-x,y,m-y)<10:
        raise ValueError("review small cell counts")
    a,b = x/n,y/m
    se = sqrt(a*(1-a)/n+b*(1-b)/m)
    half = float(norm.ppf(1-alpha/2))*se
    return b-a,b-a-half,b-a+half
