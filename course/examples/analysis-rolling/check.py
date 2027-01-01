from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
def history(day):
    return db.execute(sql,{"first":"2026-05-"+day}).fetchall()
out = history("04")
for r in out[:4]:
    print(r)
assert len(out)==13 and out[0][2] is None and out[-1][3] is None
assert out[3][2:]==("2026-05-06","2026-05-10",780,3,480.0)
assert out[0][5]==1 and history("08")[0]==out[3]
assert history("25")==[]
db.close()
