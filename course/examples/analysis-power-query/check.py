from bi import model,select,metrics

events,people,days = model()
import csv
from datetime import date
from decimal import Decimal
def verify(rows):
    seen = set()
    for r in rows:
        date.fromisoformat(r["day"])
        t = Decimal(r["seconds"])
        if not r["eid"].strip() or not r["uid"].strip() or not 0<=t<=7200 or t!=int(t):
            raise ValueError("invalid row")
        if r["eid"] in seen:
            raise ValueError("duplicate")
        seen.add(r["eid"])
    return len(rows),sum(int(Decimal(r["seconds"])) for r in rows)

with open("Activity.csv",encoding="utf-8",newline="") as f:
    rows = list(csv.DictReader(f))
print(verify(rows))
assert verify(rows)==(16,6790)
for bad in [rows+[rows[1]],rows[:1]+[dict(rows[1],seconds="300.5")]+rows[2:]]:
    try:
        verify(bad)
    except ValueError as e:
        print(e)
    else:
        raise AssertionError("invalid input")
