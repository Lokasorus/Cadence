import pandas as pd
from pathlib import Path
from study import extract,START,END
from clean import clean

def analyze(d):
    raw = pd.DataFrame(d["events"]).astype({"seconds":"Int64"})
    if raw.eid.isna().any() or raw.drop_duplicates().eid.duplicated().any():
        raise ValueError("ambiguous event key")
    raw["position"] = range(1,len(raw)+1)
    x = raw.merge(pd.DataFrame(d["sessions"]),on="sid",how="left",validate="many_to_one")
    x["reason"] = "accepted"
    ids = [u["uid"] for u in d["learners"]]
    rules = [
        (x.eid.duplicated(),"duplicate"),
        (x.kind.ne("study"),"other"),
        (~x.uid.isin(ids),"orphan"),
        (x.seconds.isna(),"missing"),
        (~x.seconds.between(0,7200),"range")]
    for mask,reason in rules:
        x.loc[mask & x.reason.eq("accepted"),"reason"] = reason
    bad = x.loc[x.reason.ne("accepted"),["position","eid","reason"]]
    good = x.loc[x.reason.eq("accepted")].copy()
    t = pd.to_datetime(good.started,utc=True)
    assert t.between(START,END,inclusive="left").all()
    good["week"] = (t-START).dt.days//7+1
    good["active"] = good.uid.where(good.seconds.ge(300))
    report = good.groupby("week").agg(events=("eid","size"),
            seconds=("seconds","sum"),learners=("active","nunique"))
    assert len(raw)==len(good)+len(bad) and good.eid.is_unique
    return report,bad

d = extract()
report,bad = analyze(d)
assert sorted(bad[["eid","reason"]].itertuples(index=False,name=None))==sorted(clean(d)[1])
assert report.to_numpy().tolist()==[[6,2400,3],[5,2281,4],[5,2109,2]]
print(report.to_numpy().tolist())
print(bad.position.tolist())
report.to_csv("weekly.csv")
bad.to_csv("issues.csv",index=False)
before = Path("weekly.csv").read_bytes()
pd.testing.assert_frame_equal(report,analyze(extract())[0])
d["events"].append(dict(d["events"][0],seconds=330))
try:
    analyze(d)
except ValueError as e:
    print("hold",e)
else:
    raise AssertionError("conflict passed")
assert Path("weekly.csv").read_bytes()==before
