from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
from study import extract,START,END
from clean import weekly
def report(cut):
    if type(cut) is not int or not 0<=cut<=7200:
        raise ValueError("invalid cutoff")
    args = dict(start=START.date().isoformat(),stop=END.date().isoformat(),cut=cut)
    return db.execute(sql,args).fetchall()

base = report(300)
for r in base:
    print(r)
assert [r[1:] for r in base]==[(4,6,4,3,2400),(5,5,5,4,2281),(6,5,3,2,2109)]
assert [r[4] for r in base]==list(map(len,weekly(extract())))
assert [r[3:5] for r in report(901)]==[(0,0)]*3
try:
    report(-1)
except ValueError as e:
    print(e)
else:
    raise AssertionError("invalid threshold")
db.execute("DELETE FROM activity WHERE week=2")
assert report(300)[1][1:]==(5,0,0,0,0)
db.close()
