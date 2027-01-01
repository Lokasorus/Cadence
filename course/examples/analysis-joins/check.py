from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
bad = db.execute("""SELECT COUNT(*),SUM(seconds)
                    FROM activity LEFT JOIN tasks USING(uid)""").fetchone()
print("raw join",bad)
out = db.execute(sql).fetchall()
print(out)
assert bad==(20,8470)
assert len(out)==6 and out[-1]==("L6",1150,0,0)
assert [sum(x[i] for x in out) for i in [1,2,3]]==[6790,6,4]
db.execute("INSERT INTO tasks VALUES ('T7','L1','Testing',0)")
updated = db.execute(sql).fetchall()
assert updated[0]==("L1",1680,3,1)
assert updated[1:]==out[1:]
db.close()
