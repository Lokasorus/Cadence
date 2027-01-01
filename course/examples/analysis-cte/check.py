from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
stages = sql.split("SELECT w, COUNT(*)")[0]
def report():
    conflicts = db.execute(stages+"""SELECT eid FROM payloads
                           GROUP BY eid HAVING COUNT(*)>1 ORDER BY eid""").fetchall()
    if conflicts:
        raise ValueError(conflicts)
    return db.execute(sql).fetchall()
for name in ["payloads","measured","per_person"]:
    print(name,db.execute(stages+"SELECT COUNT(*) FROM "+name).fetchone()[0])
print(report())
assert report()==[(1,3,2220),(2,4,2281),(3,2,1570)]
db.execute("INSERT INTO deliveries VALUES ('E01','S01','study',650)")
try:
    report()
except ValueError as e:
    print("resolve",e)
else:
    raise AssertionError("conflict ignored")
db.close()
