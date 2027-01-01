from study import extract
from clean import clean, weekly

data = extract()
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from study import START

def bucket(stamp,zone):
    instant = datetime.fromisoformat(stamp)
    if instant.tzinfo is None:
        raise ValueError("offset required")
    local = instant.astimezone(zone).date()
    day = (local-START.date()).days
    return 1+day//7 if 0 <= day < 21 else None

rows,_ = clean(data)
india = ZoneInfo("Asia/Kolkata")
for zone in [timezone.utc,india]:
    groups = {w:set() for w in [1,2,3]}
    for r in rows:
        w = bucket(r["started"],zone)
        if w and r["seconds"]>=300:
            groups[w].add(r["uid"])
    print(str(zone),[sorted(x) for x in groups.values()])
assert [len(v) for v in groups.values()]==[3,3,3]
edge = datetime(2026,5,18,tzinfo=india)
assert bucket(edge.isoformat(),india)==3
assert bucket((edge-timedelta(microseconds=1)).isoformat(),india)==2
assert bucket(data["sessions"][17]["started"],india) is None
try:
    bucket("2026-05-18T00:00",india)
except ValueError as e:
    print(e)
