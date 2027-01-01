import pandas as pd
from study import extract
d = extract()
raw = pd.DataFrame(d["events"]).astype({"seconds":"Int64"}).drop_duplicates()
assert raw.eid.is_unique
linked = raw.loc[raw.kind.eq("study") & raw.sid.isin(
    [s["sid"] for s in d["sessions"]])].set_index("eid")
s = linked.seconds
missing = s.isna()
bad = s.notna() & ~s.between(0,7200)
valid = s.mask(bad)
ok = valid.ge(300)
print("missing",s.index[missing].tolist(),"range",s.index[bad].tolist())
print("true",int(ok.sum()),"false",int((~ok).sum()),"unknown",int(ok.isna().sum()))
print(f"measured {ok.mean():.2%}",f"verified {ok.fillna(False).mean():.2%}",
      f"upper {ok.fillna(True).mean():.2%}")
assert s.ge(300).sum()==13 and ok.sum()==12
assert ok.count()==16 and len(ok)==18
assert pd.isna(ok.loc["E10"]) and pd.isna(ok.loc["E16"])
assert pd.isna(pd.Series([pd.NA],dtype="Int64").sum(min_count=1))
