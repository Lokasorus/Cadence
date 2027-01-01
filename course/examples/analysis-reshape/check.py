import pandas as pd
from study import extract
from clean import clean

data = extract()
rows,issues = clean(data)
frame = pd.DataFrame(rows)
people = pd.DataFrame(data["learners"])
joined = frame.merge(people,on="uid",how="left",validate="many_to_one")
assert joined.device.isin(["mobile","desktop"]).all()
hits = joined.loc[joined.seconds>=300]
try:
    hits.pivot(index="week",columns="device",values="uid")
except ValueError:
    print("duplicate coordinates")
else:
    raise AssertionError("expected repeated keys")

long = hits.groupby(["week","device"],as_index=False).agg(
    events=("eid","size"),active=("uid","nunique"))
print(list(long.itertuples(index=False,name=None)))
wide = (long.pivot(index="week",columns="device",values="active")
        .reindex(index=[1,2,3],columns=["mobile","desktop"]).fillna(0).astype(int))
print(wide.to_numpy().tolist())
assert wide.sum(axis=1).tolist()==[3,4,2]
tidy = wide.reset_index().melt(id_vars="week",value_name="active")
assert len(tidy)==6 and tidy.active.sum()==9
