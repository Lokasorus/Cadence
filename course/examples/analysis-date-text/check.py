from activity import export
import csv

rows = export('.')
from datetime import datetime,timedelta,timezone
def parse(text):
    ts = datetime.strptime(text,"%Y-%m-%dT%H:%M:%SZ")
    if ts.strftime("%Y-%m-%dT%H:%M:%SZ") != text:
        raise ValueError("unexpected timestamp")
    return ts.replace(tzinfo=timezone.utc)
for r in rows:
    utc = parse(r["started"])
    monday = utc.date()-timedelta(days=utc.weekday())
    assert monday.day==4+7*(r["week"]-1)
    if r["eid"]=="E12":
        local = utc.astimezone(timezone(timedelta(hours=5,minutes=30)))
        print(r["eid"],monday,local.isoformat())
        assert local.day==18 and local.hour==1
for invalid in ["2026-05-32T20:00:00Z","2026-05-17T20:00:00+02:00"]:
    try:
        parse(invalid)
    except ValueError:
        print("reject",invalid)
    else:
        raise AssertionError(invalid)
