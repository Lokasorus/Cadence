import numpy as np
from scipy.stats import norm,false_discovery_control
from study import SEED
ps = np.array([.004,.009,.013,.12,.22,.32,.51,.6,.8,.93])
adjusted = false_discovery_control(ps,method="bh")
print("independent family",round(1-.95**10,4))
print("selections",int((ps<=.005).sum()),int((adjusted<=.05).sum()))
assert (adjusted<=.05).sum()==3
rng = np.random.default_rng(SEED)
steps = rng.normal(size=(50000,10))
scores = steps.cumsum(axis=1)/np.sqrt(np.arange(1,11))
p = 2*norm.sf(abs(scores))
last = (p[:,-1]<=.05).mean()
peek = (p.min(axis=1)<=.05).mean()
guarded = (p.min(axis=1)<=.005).mean()
print("final,any,budgeted",*[round(float(x),4) for x in (last,peek,guarded)])
assert .04<last<.06 and peek>last and guarded<.055
