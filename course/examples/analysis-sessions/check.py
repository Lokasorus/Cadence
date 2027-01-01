from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
db.execute("CREATE TABLE stream(uid TEXT,eid TEXT PRIMARY KEY,ts TEXT NOT NULL)")
def add(user,key,day,hm):
    stamp = f"2026-05-{day:02}T{hm}:00Z"
    db.execute("INSERT INTO stream VALUES(?,?,?)",(user,key,stamp))
for row in [("L1","C",5,"00:40"),("L1","A",4,"23:50"),("L2","X",5,"00:10"),
            ("L1","B",5,"00:10"),("L1","D",5,"00:45")]:
    add(*row)
def visits(gap):
    return db.execute(sql,{"gap":gap}).fetchall()
print(visits(1800))
assert [r[-1] for r in visits(1800)]==[1,1,2,2,1]
assert max(r[-1] for r in visits(1801))==1
add("L1","E",5,"00:25")
print("late",visits(1800))
assert max(r[-1] for r in visits(1800))==1
db.close()
