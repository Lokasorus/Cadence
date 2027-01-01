from activity import export
import csv

rows = export('.')
from datetime import datetime
with open("activity.csv",encoding="utf-8",newline="") as f:
    table = list(csv.reader(f))
assert table[0]==["eid","sid","uid","started","week","seconds"]
typed = []
for eid,sid,uid,start,w,s in table[1:]:
    assert start.endswith("Z") and datetime.fromisoformat(start).tzinfo
    assert w in {"1","2","3"} and s.isdecimal() and 0<=int(s)<=7200
    typed.append([eid,sid,uid,start,int(w),int(s)])
def controls(records):
    numbers = [r[5] for r in records if type(r[5]) is int]
    return len(records),len(numbers),sum(numbers)
print(typed[1],controls(typed))
typed[1][5] = "300"
print("text",controls(typed))
assert controls(typed)==(16,15,6490)
typed[1][5] = int(typed[1][5])
assert controls(typed)==(16,16,6790)
