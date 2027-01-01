{"id": "capstone-platform", "p": "ai", "g": "Agentic AI", "title": "Agent platform", "level": "Advanced", "tags": ["Build a small durable platform for tenant-scoped agent runs", "Projects"], "prerequisites": "Durable jobs, tenant isolation, idempotency and evaluation", "related": ["agentprod-idempotency", "agentprod-durable", "agentprod-scaling", "capstone-rag"], "sources": {"LangGraph · Persistence and durable execution": "https://docs.langchain.com/oss/python/langgraph/durable-execution", "AWS · Making retries safe with idempotent APIs": "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/", "OWASP · Authorization guidance": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html", "Kubernetes · Horizontal pod autoscaling": "https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/"}, "date": "2027-01-01", "module": "Projects"}

## Build a small durable platform for tenant-scoped agent runs

A college offers a shared study assistant to several courses. Learners submit requests, workers retrieve approved material and a status page reports progress. A worker may stop halfway through a request. A delayed worker might return after a replacement has already completed it. The platform must preserve ownership, avoid duplicate jobs and publish at most one accepted result per run.

Split the system into an admission service, a durable queue, scoped execution and a result store. The admission service receives an authenticated tenant and request key. The queue stores a bounded attempt count and a lease. The worker executes a read-only study agent against that tenant's catalogue. The result store accepts completion only from the current lease holder.

## Why a lease needs a generation

A lease gives a worker a temporary claim. If the worker disappears, its lease eventually expires and another worker can take the job. Time alone cannot stop a delayed reply from the original worker. Increment a generation on every successful claim and require the matching generation on completion. This value acts as a fencing token at the storage boundary.

Use a short atomic operation to claim work, then release the database while the agent runs. Holding a write transaction during a model call would block unrelated tenants. A worker that outlives its lease must renew through a controlled operation or discard its result. Side effects outside the result store need their own deduplication.

```dot
"scoped submission" -> "durable queue"
"durable queue" -> "claim generation 1"
"claim generation 1" -> "lease expires"
"lease expires" -> "claim generation 2"
"claim generation 2" -> "conditional completion"
"conditional completion" -> "tenant result"
"late generation 1" -> "reject stale write"
```

## Worked example

Use a file-backed SQLite database and an explicit clock. Two course tenants both use request key R. A retry from the first tenant should return its existing run. The first claim expires during a connection restart. A replacement worker consults a different glossary for each tenant. The original worker then attempts to publish a late result.

## Implementation

Save as `capstone-platform.py` and run `python capstone-platform.py` with Python 3.11 or newer.

```python
import sqlite3
from pathlib import Path
from contextlib import closing
from tempfile import TemporaryDirectory

schema = """
CREATE TABLE runs(
  tenant TEXT, token TEXT, question TEXT NOT NULL,
  state TEXT DEFAULT 'queued', generation INT DEFAULT 0,
  deadline INT DEFAULT 0, answer TEXT,
  PRIMARY KEY(tenant,token)
);
CREATE INDEX ready ON runs(state,deadline);
"""

def submit(db, tenant, token, question):
    with db:
        db.execute("INSERT OR IGNORE INTO runs(tenant,token,question) "
                   "VALUES(?,?,?)", (tenant,token,question))
        old, state = db.execute("SELECT question,state FROM runs "
                                "WHERE tenant=? AND token=?", (tenant,token)).fetchone()
        if old != question:
            raise ValueError("different intent")
        return state

def claim(db, now):
    with db:
        db.execute("BEGIN IMMEDIATE")
        db.execute("UPDATE runs SET state='failed' WHERE state='working' "
                   "AND deadline<=? AND generation>=2", (now,))
        row = db.execute("""
          UPDATE runs SET state='working', generation=generation+1, deadline=?
          WHERE rowid=(SELECT rowid FROM runs WHERE state='queued'
             OR (state='working' AND deadline<=? AND generation<2)
             ORDER BY rowid LIMIT 1)
          RETURNING tenant,token,generation,question
        """, (now+5,now)).fetchone()
        return row

def solve(job):
    tenant, _, _, question = job
    glossary = {"A":{"queue":"FIFO"}, "B":{"queue":"waiting line"}}
    words = question.casefold().split()
    for word in words[:4]:
        if word in glossary[tenant]:
            return glossary[tenant][word]
    return "ask for clarification"

def finish(db, job, now, answer):
    tenant, token, generation, _ = job
    with db:
        changed = db.execute("""
          UPDATE runs SET state='done', answer=?
          WHERE tenant=? AND token=? AND generation=?
            AND state='working' AND deadline>?
        """, (answer,tenant,token,generation,now))
        return changed.rowcount == 1

def read(db, tenant, token):
    return db.execute("SELECT state,answer FROM runs WHERE tenant=? AND token=?",
                      (tenant,token)).fetchone()

with TemporaryDirectory() as folder:
    path = Path(folder) / "platform.db"
    with closing(sqlite3.connect(path)) as db:
        db.executescript(schema)
        for tenant in ("A","A","B"):
            submit(db,tenant,"R","Explain queue")
        assert db.execute("SELECT count(*) FROM runs").fetchone()[0] == 2
        stale = claim(db,0)
    with closing(sqlite3.connect(path)) as db:
        fresh = claim(db,5)
        assert fresh[2] == 2 and finish(db,fresh,6,solve(fresh))
        assert not finish(db,stale,7,"late")
        other = claim(db,7)
        assert finish(db,other,8,solve(other))
        assert read(db,"A","R") == ("done","FIFO")
        assert read(db,"B","R") == ("done","waiting line")
        assert read(db,"C","R") is None
        print(read(db,"A","R"), read(db,"B","R"))
        submit(db,"A","S","Help")
        claim(db,10)
        claim(db,15)
        assert claim(db,20) is None
        print(read(db,"A","S"))
        assert read(db,"A","S") == ("failed",None)
```

```text
('done', 'FIFO') ('done', 'waiting line')
('failed', None)
```

## Reading the result

Generation one ends at tick five. The replacement obtains generation two and finishes at tick six. The late completion changes zero rows. Tenant B has the same request key but its own row and glossary. A third job loses both attempts and transitions to failed on the next sweep. The example requires SQLite 3.35 or newer for RETURNING.

This is a local platform kernel with an intentionally small deterministic agent. A production service should authenticate tenants before dispatch, restrict worker access, isolate secrets and use an authoritative clock. The worker in this fixture is trusted to use its assigned tenant. A separate execution service would need scoped access to each catalogue and a verified lease identity.

FIFO ordering by row ID can let a noisy tenant monopolize workers. Add per-tenant admission, fair scheduling and budget reservations. Measure queue age, expired leases, stale completions, verified task outcomes and cost per accepted result. A readiness review should include failure injection at every transition and a migration plan for old jobs.

## Interview questions

### Why use the tenant in the primary key?

Idempotency belongs to a caller's namespace. Without that scope an unrelated caller can collide with another run or receive its result.

### Why is checking only the working state unsafe?

A replacement may also be working. The earlier worker could then complete a job it no longer owns. A matching generation identifies the specific claim.

### Does rejecting the late result prevent a duplicate external write?

It protects this result table. An external destination needs its own conditional operation, idempotency key or reconciliation protocol.

## Revision

Admit a stable scoped intent, claim work durably, fence stale completions and test restart, isolation and exhaustion before scaling.
