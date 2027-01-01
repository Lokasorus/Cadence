import numpy as np
from clean import clean
from study import extract
x = np.array([r["seconds"] for r in clean(extract())[0]],dtype=float)
q = np.percentile(x,[25,50,75,90,95],method="linear")
print("mean",float(x.mean()),"percentiles",q.tolist())
print("IQR",float(q[2]-q[0]),"SD",round(float(x.std()),2),
      "sample SD",round(float(x.std(ddof=1)),2))
assert np.isclose(x.mean()*len(x),6790)
assert q.tolist()==[299.75,390,600,685,765]
assert np.percentile(x,90,method="higher")==720
corrupt = np.append(x,86400)
print("bad timer",round(float(corrupt.mean()),2),float(np.median(corrupt)))
def sample_sd(values):
    return float(np.std(values,ddof=1)) if len(values)>1 else None
assert sample_sd([300]) is None and sample_sd([300,300])==0
