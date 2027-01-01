import pandas as pd
from study import extract
from clean import clean

data = extract()
rows,issues = clean(data)
frame = pd.DataFrame(rows)
frame["started"] = pd.to_datetime(frame.started,utc=True)
events = frame.set_index("started").sort_index()
def summarize(zone):
    x = events.tz_convert(zone)
    calendar = pd.date_range("2026-05-04",periods=3,freq="W-MON",tz=zone)
    good = x.loc[x.seconds.ge(300)]
    return (good.uid.resample("W-MON",closed="left",label="left")
            .nunique().reindex(calendar,fill_value=0))

utc = summarize("UTC")
print([(d.date().isoformat(),int(v)) for d,v in utc.items()])
print("Kolkata",summarize("Asia/Kolkata").tolist())
assert utc.tolist()==[3,4,2] and summarize("Asia/Kolkata").tolist()==[3,3,3]
totals = events.seconds.resample("W-MON",closed="left",label="left").sum()
assert totals.tolist()==[2400,2281,2109]
edge = pd.Timestamp("2026-05-11",tz="UTC")
probe = pd.Series([1,2],index=[edge-pd.Timedelta(seconds=1),edge])
for side in ["left","right"]:
    bins = probe.resample("W-MON",closed=side,label="left").sum()
    print(side,bins.tolist())
assert probe.resample("W-MON",closed="left",label="left").sum().tolist()==[1,2]
