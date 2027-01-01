from math import ceil,sqrt
from scipy.stats import norm
from trial import counts,trial
def required(a,b,alpha=.05,power=.8):
    if not (0<a<b<1 and 0<alpha<1 and .5<power<1):
        raise ValueError("check design inputs")
    m = (a+b)/2
    z = norm.ppf(1-alpha/2)
    target = norm.ppf(power)
    return ceil(((z*sqrt(2*m*(1-m))+target*sqrt(a*(1-a)+b*(1-b)))/(b-a))**2)

for b in [.45,.44,.43]:
    print(f"{b:.0%}",required(.41,b))
n = required(.41,.45)
print("invitations",ceil(2*n/.8))
assert n==2404 and required(.41,.44)==4262
assert all(size<n for _,size in counts(trial(),"activated"))
try:
    required(.41,.41)
except ValueError as e:
    print(e)
else:
    raise AssertionError("zero difference")
