from business import business

data = business()
from collections import Counter
from datetime import date,timedelta
first = {}
for r in sorted(data["sales"],key=lambda r:r["sold"]):
    first.setdefault(r["customer"],date.fromisoformat(r["sold"]))
touches = [("C1",1,"newsletter"),("C1",3,"search"),("C2",4,"search"),
           ("C3",10,"newsletter"),("C4",8,"search"),("C4",19,"newsletter")]
def attribution(last):
    totals = Counter()
    for customer,order in first.items():
        hits = sorted((date(2026,5,day),i,channel)
                      for i,(c,day,channel) in enumerate(touches)
                      if customer==c and order-timedelta(days=7)<=date(2026,5,day)<order)
        key = hits[-1 if last else 0][2] if hits else "unattributed"
        totals[key]+=1
    return totals
for last in [False,True]:
    result = attribution(last)
    print("last" if last else "first",sorted(result.items()))
    assert sum(result.values())==len(first)==4
    assert result["unattributed"]==1
assert attribution(False)["search"]==1 and attribution(True)["search"]==2
