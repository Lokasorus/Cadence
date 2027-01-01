from business import business

data = business()
from collections import Counter
def summarize(sales,refunds):
    orders = {s["order_id"]:s for s in sales}
    if len(orders)!=len(sales):
        raise ValueError("duplicate order")
    credit,seen = Counter(),set()
    for r in refunds:
        k = r["order_id"]
        if k not in orders or r["refund_id"] in seen or r["cents"]<=0:
            raise ValueError("bad credit")
        seen.add(r["refund_id"])
        credit[k] += r["cents"]
        if credit[k]>orders[k]["gross_cents"]:
            raise ValueError("over-refund")
    net = sum(s["gross_cents"] for s in sales)-sum(credit.values())
    return net,net-sum(s["cost_cents"] for s in sales)

sales,refunds = data["sales"],data["refunds"]
net,part = summarize(sales,refunds)
print(net,part,f"{part/net:.2%}",part//len(sales))
assert (net,part)==(12700,6600)
assert summarize([],[])==(0,0)
try:
    summarize(sales,refunds+[dict(refunds[0],refund_id="R4",cents=2300)])
except ValueError as e:
    print(e)
else:
    raise AssertionError("excess refund allowed")
