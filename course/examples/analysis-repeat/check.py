from business import business

data = business()
from collections import defaultdict
from datetime import date,timedelta
from study import END
def summarize(sales,horizon):
    dates = defaultdict(set)
    for r in sales:
        d = date.fromisoformat(r["sold"])
        if d<END.date():
            dates[r["customer"]].add(d)
    result = {}
    for customer,days in sorted(dates.items()):
        start = min(days)
        final = start+timedelta(days=horizon)
        result[customer] = (None if final>=END.date()
                            else any(start<d<=final for d in days))
    return result
sales = data["sales"]
flags = summarize(sales,14)
print(flags)
known = [v for v in flags.values() if v is not None]
print("retained",sum(known),"eligible",len(known))
assert flags=={"C1":True,"C2":False,"C3":None,"C4":None}
changed = [dict(r,sold="2026-05-19") if r["order_id"]=="O6" else r for r in sales]
assert summarize(changed,14)["C2"] is True
assert all(x is None for x in summarize(sales,30).values())
