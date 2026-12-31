{"id": "triggers", "p": "book", "g": "DBMS", "title": "Triggers", "level": "Intermediate", "tags": ["Recording transitions automatically", "DBMS"], "prerequisites": "Updates and transactions", "related": ["procedures", "denorm"], "sources": {"CREATE TRIGGER": "https://sqlite.org/lang_createtrigger.html", "Query Language Understood by SQLite": "https://sqlite.org/lang.html", "DBMS Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/dbms/"}, "date": "2026-12-31"}

## Recording transitions automatically

A study journal needs a history of actual changes in completion status. Several importers and screens can edit the same table. Requiring every writer to remember a second insert risks missing events. An AFTER UPDATE trigger can append a history row whenever the stored status changes.

A trigger has an event, an optional predicate and a body. OLD represents the row before the change. NEW represents the proposed or resulting values. SQLite executes the trigger for each affected row. An UPDATE mentioning the done column can still set the value to itself, so the event alone does not prove a transition occurred.

Database writes made by this trigger participate in the same transaction as the original statement. A rollback reverses both. A triggered external message would need a separate delivery protocol because the database cannot undo an email.

```dot
"UPDATE lesson" -> "Compare OLD and NEW"
"Compare OLD and NEW" -> {"Equal · no history" "Changed · insert history"}
"Changed · insert history" -> {"Commit both" "Roll back both"}
```

## Worked example

Start two lessons at zero. Updating both to one writes two events. Assigning one again to lesson 1 should produce none. A final transaction changes lesson 2 back to zero and then rolls back. Its provisional history entry disappears too.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE lesson(id INTEGER PRIMARY KEY,done INTEGER NOT NULL CHECK(done IN(0,1)));
CREATE TABLE history(seq INTEGER PRIMARY KEY,lesson INTEGER,old_value INTEGER,new_value INTEGER);
CREATE TRIGGER record_change AFTER UPDATE OF done ON lesson
WHEN OLD.done IS NOT NEW.done
BEGIN
 INSERT INTO history(lesson,old_value,new_value)
 VALUES(NEW.id,OLD.done,NEW.done);
END;
INSERT INTO lesson VALUES(1,0),(2,0);
UPDATE lesson SET done=1;
UPDATE lesson SET done=1 WHERE id=1;
BEGIN;
UPDATE lesson SET done=0 WHERE id=2;
ROLLBACK;
SELECT lesson,old_value,new_value FROM history ORDER BY lesson;
```

```text
1|0|1
2|0|1
```

## Reading the result

The final query orders by lesson rather than assuming a row-processing order. IS NOT handles nullable comparisons in SQLite even though this schema requires done. For n changed rows the trigger adds n inserts plus any history-index maintenance. Measure import latency and storage growth before attaching history to a high-volume table.

## Interview questions

### What happens if the history insert fails?

With ordinary abort behavior an unhandled constraint failure in the trigger can abort the originating statement too. Define whether the operation is allowed to proceed without an audit event.

### Why not audit by polling the current state?

Two opposite edits can occur between polls and disappear from the observed result. A transition log captures their order as events.

### Can triggers cause unexpected recursion?

A trigger that updates its own source or another table that writes back can create a cycle. Keep the write graph small and test bulk updates and recursive settings.

## Revision

Name the event, check for a real state transition and verify transactional behavior using a no-op and a rollback.
