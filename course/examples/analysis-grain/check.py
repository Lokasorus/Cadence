from study import extract
import sqlite3
from contextlib import closing

data = extract()
with closing(sqlite3.connect(":memory:")) as db:
    db.executescript("""
    PRAGMA foreign_keys=ON;
    CREATE TABLE learners(uid TEXT NOT NULL PRIMARY KEY);
    CREATE TABLE sessions(sid TEXT NOT NULL PRIMARY KEY,
      uid TEXT NOT NULL REFERENCES learners(uid));
    CREATE TABLE tasks(tid TEXT NOT NULL PRIMARY KEY,
      uid TEXT NOT NULL REFERENCES learners(uid));
    """)
    db.executemany("INSERT INTO learners VALUES (:uid)",data["learners"])
    db.executemany("INSERT INTO sessions VALUES (:sid,:uid)",data["sessions"])
    db.executemany("INSERT INTO tasks VALUES (:tid,:uid)",data["tasks"])
    pairs = db.execute("""SELECT COUNT(*) FROM sessions
       JOIN tasks USING(uid) WHERE uid='L1'""").fetchone()[0]
    assert pairs == 8
    print("L1 raw pairs",pairs)
    summary = db.execute("""
      WITH s AS (SELECT uid, COUNT(*) n FROM sessions GROUP BY uid),
           t AS (SELECT uid, COUNT(*) n FROM tasks GROUP BY uid)
      SELECT l.uid,COALESCE(s.n,0),COALESCE(t.n,0)
      FROM learners l LEFT JOIN s USING(uid) LEFT JOIN t USING(uid)
      ORDER BY l.uid
    """).fetchall()
    assert len(summary) == 6 and summary[-1] == ("L6",2,0)
    assert sum(r[1] for r in summary) == 18 and sum(r[2] for r in summary) == 6
    print(summary)
    for test in [("S01","L1"),("S99","L9")]:
        try:
            db.execute("INSERT INTO sessions VALUES (?,?)",test)
        except sqlite3.IntegrityError as e:
            print(e.sqlite_errorname)
        else:
            raise AssertionError("constraint missed")
