from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
def report(cut):
    return db.execute(sql,{"cut":cut}).fetchall()
weekly = report(300)
print(weekly)
assert weekly==[(1,6,4,3,2220),(2,5,5,4,2281),(3,5,3,2,1570)]
assert all(r[2:]==(0,0,0) for r in report(901))
people = db.execute("SELECT count(DISTINCT uid) FROM activity WHERE seconds>=300").fetchone()[0]
print("learner-weeks",sum(r[3] for r in weekly),"people",people)
assert people==6
raw = db.execute("SELECT count(*),count(seconds),count(DISTINCT eid) FROM deliveries").fetchone()
print("raw",raw)
assert raw==(21,20,20)
db.close()
