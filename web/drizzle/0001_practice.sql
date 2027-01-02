CREATE TABLE IF NOT EXISTS practice_attempts (
 owner TEXT NOT NULL, id TEXT NOT NULL, started INTEGER NOT NULL, deadline INTEGER NOT NULL,
 submitted INTEGER, report TEXT, PRIMARY KEY(owner,id)
);
