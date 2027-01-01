"""Build three small CSV tables in a new lab folder and validate references."""
from study import extract,START,END
from clean import clean
from datetime import timedelta
from pathlib import Path
import csv

def save(name,rows):
    with Path(name+".csv").open("w",encoding="utf-8",newline="") as f:
        out = csv.DictWriter(f,fieldnames=list(rows[0]))
        out.writeheader()
        out.writerows(rows)

def model():
    data = extract()
    people = data["learners"]
    events = [dict(eid=r["eid"],uid=r["uid"],day=r["started"][:10],
                   seconds=r["seconds"]) for r in clean(data)[0]]
    days = []
    for offset in range((END-START).days):
        d = START.date()+timedelta(days=offset)
        days.append(dict(day=d.isoformat(),monday=(d-timedelta(days=d.weekday())).isoformat()))
    for name,rows in [("Activity",events),("Learner",people),("Dates",days)]:
        save(name,rows)
    return events,people,days

def select(events,people,days,monday=None,device=None):
    ids = {r["uid"]:r["device"] for r in people}
    weeks = {r["day"]:r["monday"] for r in days}
    if len(ids)!=len(people) or len(weeks)!=len(days):
        raise ValueError("nonunique dimension")
    if any(r["uid"] not in ids or r["day"] not in weeks for r in events):
        raise ValueError("unmatched key")
    return [r for r in events if (monday is None or weeks[r["day"]]==monday)
            and (device is None or ids[r["uid"]]==device)]

def metrics(rows):
    qualified = [r for r in rows if r["seconds"]>=300]
    return (len(rows),sum(r["seconds"] for r in rows),len(qualified),
            len({r["uid"] for r in qualified}))

if __name__=="__main__":
    model()
