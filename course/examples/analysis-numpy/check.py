import numpy as np
from clean import clean
from study import extract
rows,_ = clean(extract())
x = np.array([r["seconds"] for r in rows],dtype=np.int64)
cuts = np.array([300,420,600,901])
mask = x[:,None] >= cuts[None,:]
counts = mask.sum(axis=0)
totals = np.where(mask,x[:,None],0).sum(axis=0)
means = np.full(len(cuts),np.nan)
np.divide(totals,counts,out=means,where=counts>0)
print(mask.shape,counts.tolist(),means.round(2).tolist())
assert counts.tolist()==[sum(r["seconds"]>=c for r in rows) for c in cuts]
assert np.isnan(means[-1])
try:
    x >= cuts
except ValueError:
    print("incompatible shapes",x.shape,cuts.shape)
else:
    raise AssertionError("missing axis")
sample = x[:3]
assert (sample>=cuts[:3]).shape==(3,)
assert (sample[:,None]>=cuts[:3]).sum(axis=0).tolist()==[3,2,1]
