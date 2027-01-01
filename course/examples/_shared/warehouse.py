"""In-memory SQLite teaching database. Only the importer's fixed table list is used."""
import sqlite3
from study import extract
from clean import clean

def connect():
    db = sqlite3.connect(":memory:")
    db.executescript("""
    PRAGMA foreign_keys = ON;
    CREATE TABLE learners(uid TEXT PRIMARY KEY, joined TEXT NOT NULL,
      device TEXT NOT NULL) STRICT;
    CREATE TABLE sessions(sid TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES learners,
      started TEXT NOT NULL) STRICT;
    CREATE TABLE deliveries(eid TEXT, sid TEXT, kind TEXT, seconds INTEGER) STRICT;
    CREATE TABLE activity(eid TEXT PRIMARY KEY, sid TEXT NOT NULL REFERENCES sessions,
      kind TEXT NOT NULL CHECK(kind='study'), seconds INTEGER NOT NULL CHECK(seconds BETWEEN 0 AND 7200),
      uid TEXT NOT NULL REFERENCES learners, started TEXT NOT NULL,
      week INTEGER NOT NULL CHECK(week BETWEEN 1 AND 3)) STRICT;
    CREATE TABLE tasks(tid TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES learners,
      title TEXT NOT NULL, done INTEGER NOT NULL) STRICT;
    """)
    d = extract()
    accepted,_ = clean(d)
    for name,rows in [("learners",d["learners"]),("sessions",d["sessions"]),
                      ("deliveries",d["events"]),("activity",accepted),("tasks",d["tasks"])]:
        fields = list(rows[0])
        sql = f"INSERT INTO {name} ({','.join(fields)}) VALUES ({','.join(':'+f for f in fields)})"
        db.executemany(sql,rows)
    db.commit()
    return db
