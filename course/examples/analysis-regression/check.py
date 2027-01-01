import numpy as np
from scipy.stats import linregress,pearsonr
from study import SEED
x = np.array([1,2,3,7,8,9],dtype=float)
y = np.array([3,2,1,9,8,7],dtype=float)
groups = np.array(["short"]*3+["long"]*3)
def fit(a,b):
    if np.ptp(a)==0:
        raise ValueError("constant predictor")
    return linregress(a,b)
pooled = fit(x,y)
print(f"pooled slope {pooled.slope:.3f} r {pearsonr(x,y).statistic:.3f}")
assert np.isclose(pooled.slope,50/58)
for label in ["short","long"]:
    selected = groups==label
    line = fit(x[selected],y[selected])
    print(label,float(line.slope))
    assert line.slope==-1
order = np.random.default_rng(SEED).permutation(len(x))
assert np.isclose(fit(x[order],y[order]).slope,pooled.slope)
try:
    fit(np.ones_like(x),y)
except ValueError as e:
    print(e)
else:
    raise AssertionError("undefined slope")
