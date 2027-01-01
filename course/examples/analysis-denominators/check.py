from study import extract
from clean import clean, weekly

data = extract()
from datetime import datetime,timedelta
from study import START

def ratio(active,eligible):
    if not active <= eligible:
        raise ValueError("inconsistent population")
    return f"{len(active)/len(eligible):.2%}" if eligible else "undefined"

rows,_ = clean(data)
for i,active in enumerate(weekly(data)):
    start = START + timedelta(weeks=i)
    end = start+timedelta(weeks=1)
    registered = {r["uid"] for r in data["learners"] if r["joined"] < end.date().isoformat()}
    openers = {s["uid"] for s in data["sessions"]
               if start <= datetime.fromisoformat(s["started"]) < end}
    measured = {r["uid"] for r in rows if r["week"] == i+1}
    assert active <= measured <= openers <= registered
    print(i+1,len(active),ratio(active,registered),ratio(active,openers),ratio(active,measured))
assert (len(registered),len(openers),len(measured)) == (6,5,4)
assert ratio(set(),set()) == "undefined"
try:
    ratio({"L9"},registered)
except ValueError as e:
    print(e)
else:
    raise AssertionError("foreign learner accepted")
