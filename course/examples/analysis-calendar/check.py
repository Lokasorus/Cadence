from bi import model,select,metrics

events,people,days = model()
from collections import Counter
from datetime import date,timedelta
counts = Counter(r["day"] for r in events)
dates = [r["day"] for r in days]
assert len(dates)==len(set(dates))==21
assert all(date.fromisoformat(b)-date.fromisoformat(a)==timedelta(days=1)
           for a,b in zip(dates,dates[1:]))
series = [counts[d] for d in dates]
print("first week",series[:7])
print("missing",[d for d in dates if not counts[d]])
assert series[:7]==[2,1,1,0,1,0,1]
assert series.count(0)==8 and sum(series)==16
wrong = [dict(events[0],day="2026-05-04T09:00:00Z")]
try:
    select(wrong,people,days)
except ValueError as e:
    print(e)
else:
    raise AssertionError("timestamp accepted as date")
