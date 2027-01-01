"""Synthetic May 4–24, 2026 operations in UTC. All amounts are integer USD cents."""
from study import day

def business():
    # One order, one customer, gross before refunds, direct fulfillment cost.
    sales = [dict(order_id=f"O{i}",customer=f"C{c}",sold=day(d),
                  gross_cents=g,cost_cents=k)
             for i,(c,d,g,k) in enumerate([
                 (1,4,2000,900),(2,5,3000,1200),(1,11,1500,600),
                 (3,12,5000,2000),(4,18,2500,900),(2,20,1000,500)],1)]
    refunds = [dict(refund_id=f"R{i}",order_id=f"O{o}",refunded=day(d),cents=a)
               for i,(o,d,a) in enumerate([(2,6,500),(2,8,300),(4,19,1500)],1)]
    support = [dict(ticket=f"K{i}",customer=f"C{c}",opened=day(d),
                    wait_min=w,handle_min=h)
               for i,(c,d,w,h) in enumerate([(1,4,2,8),(2,5,9,12),(2,6,7,15),
                   (3,12,21,20),(4,18,3,10),(4,24,None,None)],1)]
    return dict(sales=sales,refunds=refunds,support=support)
