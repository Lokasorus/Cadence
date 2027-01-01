from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
def report(prior):
    if prior not in (1,2):
        raise ValueError("follow-up incomplete")
    return db.execute(sql,{"prior":prior}).fetchall()
baseline = report(2)
print(baseline)
assert baseline==[("desktop",2,0,0.0),("mobile",2,1,.5)]
db.execute("""INSERT INTO activity SELECT 'E99',sid,kind,seconds,uid,started,week
              FROM activity WHERE eid='E15'""")
assert report(2)==baseline
db.execute("INSERT INTO learners VALUES ('L7','2026-05-18','tablet')")
print(report(2)[-1])
assert report(2)[-1]==("tablet",0,0,None)
try:
    report(3)
except ValueError as e:
    print(e)
else:
    raise AssertionError("unknown future")
db.close()
