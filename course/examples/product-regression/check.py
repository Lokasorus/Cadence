from release import control, cue
from math import isclose

a = {"same":(1600,8), "changed":(400,4)}
b = {"same":(1600,8), "changed":(400,16)}

def reconcile(groups, arm):
    if (sum(n for n,k in groups.values()) != arm.n or
        sum(k for n,k in groups.values()) != arm.wrong):
        raise ValueError("assignment or error totals disagree")

def compare(reference, other):
    if reference.keys()!=other.keys():
        raise ValueError("missing stratum")
    total = sum(n for n,k in reference.values())
    result = {}
    for group,(n,k) in reference.items():
        m,h = other[group]
        if not (n>0 and m>0 and 0<=k<=n and 0<=h<=m):
            raise ValueError("unusable stratum")
        result[group] = n/total*(h/m-k/n)
    return result

reconcile(a,control)
reconcile(b,cue)
parts = compare(a,b)
print("points",{g:round(100*x,3) for g,x in parts.items()})
assert isclose(sum(parts.values()),.006)
mix = {"same":(1200,6), "changed":(800,8)}
assert sum(compare(a,mix).values()) == 0
print("mix only",round(100*(14/2000-12/2000),3))
try:
    reconcile(dict(b,changed=(400,17)),cue)
except ValueError as e:
    print(e)
else:
    raise AssertionError("extra error escaped")
