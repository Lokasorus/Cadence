from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
out = db.execute(sql,{"n":2}).fetchall()
for r in out:
    print(r)
assert len(out)==6 and out[0][3:]==(1,1,1) and out[1][3:]==(2,1,1)
all_rows = db.execute(sql,{"n":100}).fetchall()
assert all_rows[2]==(1,"L2",480,3,3,2)
print("top bands",[r[1] for r in all_rows if r[0]==1 and r[5]<=2])
assert db.execute(sql,{"n":0}).fetchall()==[]
assert sum(r[3]==1 for r in all_rows)==3
db.close()
