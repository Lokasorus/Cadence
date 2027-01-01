from study import extract
from clean import clean, weekly

data = extract()
from copy import deepcopy
rows,issues = clean(data)
_,prior,current = weekly(data)
print("retained",sorted(prior&current),"lost",sorted(prior-current),"entered",sorted(current-prior))
assert len(current)-len(prior)==len(current-prior)-len(prior-current)==-2
for device in ["desktop","mobile"]:
    segment = {u["uid"] for u in data["learners"] if u["device"]==device}
    print(device,sorted(prior&segment),sorted(current&segment))
def counts(cut):
    return [len({r["uid"] for r in rows if r["week"]==w and r["seconds"]>=cut})
            for w in (2,3)]
print("300",counts(300),"299",counts(299),"240",counts(240))
assert counts(299)==[4,3] and counts(240)==[4,4]
fixed = deepcopy(data)
fixed["events"][15]["seconds"]=300
assert len(weekly(fixed)[2])==3
assert ("E16","range") in issues and ("E20","orphan") in issues
