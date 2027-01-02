CREATE TABLE journals (owner TEXT PRIMARY KEY, revision INTEGER NOT NULL, data BLOB NOT NULL);
--> statement-breakpoint
CREATE TABLE connections (digest TEXT PRIMARY KEY, owner TEXT NOT NULL, scope TEXT NOT NULL, expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX by_owner ON connections(owner,scope);
--> statement-breakpoint
CREATE TABLE incoming (owner TEXT NOT NULL, scope TEXT NOT NULL, data TEXT NOT NULL, PRIMARY KEY(owner,scope));
