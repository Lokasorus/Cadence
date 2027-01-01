from bi import model,select,metrics

events,people,days = model()
from datetime import datetime,timezone,timedelta
required = datetime(2026,5,25,tzinfo=timezone.utc)
mobile = select(events,people,days,device="mobile")
allowed = {"L1","L3","L4","L6"}
def review(visible,through):
    owners = {r["uid"] for r in visible}
    expected = sorted(r["eid"] for r in events if r["uid"] in allowed)
    return (through>=required and owners<=allowed and
            sorted(r["eid"] for r in visible)==expected)

print("all",metrics(events),"mobile",metrics(mobile))
assert metrics(mobile)[:2]==(10,4690)
for rows,through in [(mobile,required),(events,required),(mobile,required-timedelta(days=1))]:
    print("release",review(rows,through))
assert review(mobile,required)
assert not review(events,required) and not review(mobile[:-1],required)
assert not review(mobile,required-timedelta(days=1))
