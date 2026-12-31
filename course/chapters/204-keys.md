{"id": "keys", "p": "book", "g": "DBMS", "title": "Keys", "level": "Intermediate", "tags": ["Identity, uniqueness and minimality", "DBMS"], "prerequisites": "Relations and uniqueness", "related": ["closure", "constraints"], "sources": {"GeeksforGeeks · Minimal superkeys": "https://www.geeksforgeeks.org/dbms/why-candidate-key-is-called-a-minimal-super-key/", "SQLite Foreign Key Support": "https://www.sqlite.org/foreignkeys.html", "DBMS Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/dbms/dbms/"}, "date": "2026-12-31"}

## Identity, uniqueness and minimality

A conference reserves numbered seats separately for each show. Seat 8 can appear in many shows, and a show has many seats. The combination of show and seat identifies one reservation. An independently generated ticket number also identifies it. The table has more than one possible identity.

A superkey is any set of attributes whose values distinguish tuples in every legal instance. A candidate key is a superkey with no redundant member. Minimal means no proper subset works. It does not mean shortest among all candidates. The primary key is the candidate chosen as the main identifier and the other candidates are alternate keys.

A surrogate ID remains stable through business edits. It does not stop two IDs representing the same booking. Keep the business uniqueness constraint alongside the surrogate primary key.

```dot
"Ticket number" -> "Reservation"
{"Show" "Seat"} -> "Unique pair" -> "Reservation"
"Reservation" -> "Holder"
```

## Worked example

Ticket 101 reserves seat 8 at show 1. Ticket 102 tries to reserve the same pair and is ignored by an explicit conflict rule. Ticket 103 reserves seat 8 at show 2, which is allowed. A fourth row proves that show alone is also insufficient.

## Implementation

Run this SQL in a fresh SQLite database. The final query returns the rows shown below, with columns separated by vertical bars.

```sql
-- SQLite
CREATE TABLE reservation(
 ticket INTEGER PRIMARY KEY,
 show_id INTEGER NOT NULL,
 seat INTEGER NOT NULL,
 holder TEXT NOT NULL,
 UNIQUE(show_id,seat)
);
INSERT INTO reservation VALUES(101,1,8,'Ada');
INSERT INTO reservation VALUES(102,1,8,'Bo')
 ON CONFLICT(show_id,seat) DO NOTHING;
INSERT INTO reservation VALUES(103,2,8,'Cy'),(104,1,9,'Di');
SELECT ticket,show_id,seat,holder FROM reservation ORDER BY ticket;
```

```text
101|1|8|Ada
103|2|8|Cy
104|1|9|Di
```

## Reading the result

The engine checks the pair atomically when inserting. Two clients that both queried availability earlier cannot bypass the uniqueness rule. Applications should check the affected-row count before promising success. Each additional unique index requires storage and usually logarithmic tree maintenance per insertion.

## A second case · Keys, uniqueness and foreign keys

A superkey distinguishes every row. Remove redundant columns until no smaller subset remains unique and you have a candidate key. One candidate becomes the primary key. Other identifiers can retain uniqueness constraints, while foreign keys ensure their references point to valid rows.

A theater uses a booking number as primary key and also requires a unique pair of show and seat. Eleven attempts cycling through six seats in the same show yield six successes and five conflicts. Another show may sell those same seats.

Make both seat and show mandatory. A separate read to check availability can race another request, so handle constraint conflicts at insertion.

## Interview questions

### Is ticket plus holder a candidate key?

Ticket already identifies the reservation. Adding holder yields a superkey with a removable attribute, so it fails minimality.

### Why specify NOT NULL on the unique pair?

SQL systems can treat nulls as distinct in uniqueness checks. A missing seat is also incompatible with the claim that the pair identifies a fixed reservation.

### How do cancellations affect uniqueness?

If cancelled reservations remain in the same table, unrestricted uniqueness may prevent resale. Separate historical events from active claims or use an appropriate filtered unique index.

## Revision

List all valid identities, test every member for necessity and preserve natural uniqueness even when the primary key is generated.
