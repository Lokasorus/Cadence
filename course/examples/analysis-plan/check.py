from pathlib import Path
from warehouse import connect

db = connect()
sql = Path('report.sql').read_text(encoding='utf-8')
db.executescript("""
CREATE TABLE history AS
WITH RECURSIVE copies(i) AS (
  VALUES(1) UNION ALL SELECT i+1 FROM copies WHERE i<1000
)
SELECT printf('%04d-',i)||uid AS uid,started,seconds FROM copies CROSS JOIN activity;
""")
args = dict(uid="0017-L1",lo="2026-05-04T00:00:00Z",hi="2026-05-11T00:00:00Z")
def inspect():
    plan = [r[3] for r in db.execute("EXPLAIN QUERY PLAN "+sql,args)]
    print(plan)
    return db.execute(sql,args).fetchall()
before = inspect()
db.execute("CREATE INDEX by_learner ON history(uid,started,seconds)")
db.execute("ANALYZE history")
after = inspect()
print(after)
assert before==after==[("2026-05-04T09:00:00Z",600),("2026-05-04T11:00:00Z",300)]
assert not db.execute(sql,dict(args,uid="unknown")).fetchall()
assert db.execute("SELECT count(*) FROM history").fetchone()==(16000,)
db.close()
