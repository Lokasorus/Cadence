from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
def days(first,last):
    return db.execute(sql,{"start":"2026-05-"+first,"stop":"2026-05-"+last}).fetchall()
rows = days("04","25")
print(rows[2:5])
print("empty dates",[d for d,n,s,m in rows if n==0])
assert len(rows)==21 and sum(n==0 for _,n,_,_ in rows)==8
assert sum(r[2] for r in rows)==6790 and rows[4][-1]==340
assert days("07","08")==[("2026-05-07",0,0,0.0)]
assert days("07","07")==[]
assert days("08","07")==[]
db.close()
