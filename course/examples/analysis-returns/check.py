from business import business

data = business()
from collections import Counter
from datetime import date
from study import START
def week(day):
    return (date.fromisoformat(day)-START.date()).days//7+1
def schedules(d):
    sales = {s["order_id"]:s for s in d["sales"]}
    assert len(sales)==len(d["sales"])
    gross,ordered,paid,total = (Counter() for _ in range(4))
    seen = set()
    for s in sales.values():
        gross[week(s["sold"])]+=s["gross_cents"]
    for r in d["refunds"]:
        s = sales[r["order_id"]]
        if r["refund_id"] in seen or r["refunded"]<s["sold"] or r["cents"]<=0:
            raise ValueError("review credit")
        seen.add(r["refund_id"])
        total[r["order_id"]]+=r["cents"]
        assert total[r["order_id"]]<=s["gross_cents"]
        ordered[week(s["sold"])]+=r["cents"]
        paid[week(r["refunded"])]+=r["cents"]
    return [(w,gross[w],gross[w]-ordered[w],gross[w]-paid[w]) for w in (1,2,3)]

rows = schedules(data)
print(rows)
assert [sum(x[i] for x in rows) for i in [1,2,3]]==[15000,12700,12700]
data["refunds"][2]["refunded"]="2026-05-10"
try:
    schedules(data)
except ValueError as e:
    print(e)
else:
    raise AssertionError("credit before order")
