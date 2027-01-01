import pandas as pd
from study import extract
from clean import clean

data = extract()
rows,issues = clean(data)
frame = pd.DataFrame(rows)
frame = frame.astype({"eid":"string","seconds":"Int64"})
frame["started"] = pd.to_datetime(frame["started"],utc=True)
assert frame.eid.notna().all() and frame.eid.is_unique
by_id = frame.set_index("eid")
ordered = by_id.sort_values("seconds",ascending=False,kind="stable")
print("first",ordered.iloc[0].name,"E01",int(ordered.loc["E01","seconds"]))
assert ordered.iloc[0].name=="E05"
ordered["review"] = False
mask = by_id.seconds.eq(300)
ordered.loc[mask,"review"] = True
flagged = sorted(ordered.index[ordered.review])
print("flagged",flagged)
assert flagged==["E02","E09"]
assert len(by_id.loc["E01":"E03"])==3 and len(by_id.iloc[0:2])==2
raw = pd.DataFrame(data["events"])
assert not raw.eid.is_unique
try:
    ordered.loc["E10"]
except KeyError:
    print("E10 excluded, inspect exceptions")
else:
    raise AssertionError("missing timer in accepted frame")
