from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
from study import extract
from clean import weekly
out = db.execute(sql,{"last":3}).fetchall()
for r in out:
    print(r)
assert [r[-1] for r in out]==[.75,.75,.25,1,0,None,1,None,None]
first,second,_ = weekly(extract())
print("initially active",sorted(first&second),len(first))
assert len(first-second)==1
assert db.execute(sql,{"last":2}).fetchall()[4][-1] is None
db.close()
