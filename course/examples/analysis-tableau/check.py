from bi import model,select,metrics

events,people,days = model()
from datetime import date,timedelta
def monday(row):
    dt = date.fromisoformat(row["day"])
    return (dt-timedelta(days=dt.weekday())).isoformat()
for device in [None,"desktop"]:
    view = select(events,people,days,device=device)
    report = []
    for d in days[::7]:
        block = [r for r in view if monday(r)==d["day"]]
        n,total,q,active = metrics(block)
        report.append((active,total))
    print(device,report)
assert report==[(1,480),(2,1321),(0,299)]
week = select(events,people,days,"2026-05-04")
assert metrics(week)[1]==2400
assert metrics([r for r in week if r["seconds"]>=300])[1]==2220
