from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
def repeat(w,minimum=300,visits=2):
    return db.execute(sql,dict(w=w,minimum=minimum,visits=visits)).fetchall()

for w in (1,2,3):
    print(w,repeat(w))
assert repeat(1)==[("L1",2,900)]
assert repeat(1,301)==[]
assert repeat(1,visits=1)==[("L1",2,900),("L4",1,900),("L2",1,420)]
wrong = db.execute("""SELECT uid FROM activity WHERE week=1
                      GROUP BY uid HAVING SUM(seconds)>=600 ORDER BY uid""").fetchall()
print("total-only rule",wrong)
assert wrong==[("L1",),("L4",)]
db.close()
