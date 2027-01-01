import csv,sqlite3
from pathlib import Path
from study import extract
from clean import weekly
from pipeline import publish,current

root = Path("study")
d = extract()
publish(d,root,"v1")
snapshot = current(root)
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE hits(eid TEXT PRIMARY KEY, uid TEXT, week INTEGER, seconds INTEGER)")
db.executemany("INSERT INTO hits VALUES(:eid,:uid,:week,:seconds)",snapshot["events"])
sql = Path("summary.sql").read_text(encoding="utf-8")
def report(minimum):
    return db.execute(sql,{"minimum":minimum}).fetchall()
table = report(300)
assert table==[(1,6,2400,3),(2,5,2281,4),(3,5,2109,2)]
assert [x[3] for x in table]==[len(g) for g in weekly(d)]
assert report(299)[-1][3]==3
db.close()
with (root/"weekly.csv").open("w",encoding="utf-8",newline="") as f:
    out = csv.writer(f)
    out.writerow(["week","events","seconds","active"])
    out.writerows(table)
with (root/"weekly.csv").open(encoding="utf-8",newline="") as f:
    check = list(csv.reader(f))[1:]
assert [tuple(map(int,r)) for r in check]==table
prior,last = table[-2:]
memo = (f"Synthetic Cadence study, May 4 to 24, 2026 UTC. Snapshot v1.\n"
        f"One qualifying event of 300 seconds or more per active learner-week.\n"
        f"Weekly active learners moved from {prior[3]} to {last[3]} in the last two weeks.\n"
        f"Measured seconds changed by {last[2]/prior[2]-1:.2%}.\n"
        f"The extract excludes {len(snapshot['issues'])} deliveries.\n"
        "Review missing and invalid timers before proposing reminders.\n"
        "Six synthetic learners cannot establish a product effect.")
(root/"memo.txt").write_text(memo,encoding="utf-8")
print(table)
print(memo)
d["events"].append(dict(d["events"][0],seconds=5))
try:
    publish(d,root,"v2")
except ValueError:
    assert current(root)==snapshot
else:
    raise AssertionError("conflicting event")
