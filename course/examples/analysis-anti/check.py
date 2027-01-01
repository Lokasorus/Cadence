from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
from datetime import timedelta
from study import START
def absent(w):
    start = START.date()+timedelta(weeks=w-1)
    end = start+timedelta(days=7)
    return db.execute(sql,dict(start=start.isoformat(),end=end.isoformat(),w=w)).fetchall()
for w in [1,2,3]:
    print(w,absent(w))
assert absent(2)==[("L4",1)]
assert absent(3)==[("L2",1),("L3",1),("L4",0),("L5",1)]
test = db.execute("""SELECT 'L4' NOT IN ('L1',NULL),
                     NOT EXISTS (SELECT 1 WHERE 'L4'=NULL)""").fetchone()
print("null comparison",test)
assert test==(None,1)
db.close()
