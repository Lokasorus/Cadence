from activity import export
import csv

rows = export('.')
def classify(value,minimum=300):
    if type(minimum) is not int or not 0<=minimum<=7200:
        raise ValueError("invalid minimum")
    if value is None or value=="":
        return "missing"
    if type(value) not in (int,float):
        return "type"
    if not 0<=value<=7200 or value!=int(value):
        return "range"
    return "qualifies" if value>=minimum else "short"
from collections import Counter
counts = Counter(classify(r["seconds"]) for r in rows)
print(sorted(counts.items()))
assert counts=={"qualifies":12,"short":4}
for t in [None,0,"300",7200,7201,299.5]:
    print(repr(t),classify(t))
try:
    classify(300,-1)
except ValueError as e:
    print(e)
else:
    raise AssertionError("bad threshold allowed")
