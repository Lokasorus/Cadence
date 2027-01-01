{"id": "devops-outage", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Rehearse a planner outage and recovery", "level": "Advanced", "tags": ["Recover the planner after losing the serving database", "Operations and reliability"], "prerequisites": "Planner integration suite, monitoring and MongoDB restore", "related": ["devops-suite", "devops-backup", "devops-incident", "devops-slo"], "sources": {"mongodump - Database Tools - MongoDB Docs": "https://www.mongodb.com/docs/database-tools/mongodump/", "mongorestore - Database Tools - MongoDB Docs": "https://www.mongodb.com/docs/database-tools/mongorestore/", "Backup Methods for a Self-Managed Deployment - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/backups/", "MongoMemoryServer | mongodb-memory-server": "https://typegoose.github.io/mongodb-memory-server/docs/api/classes/mongo-memory-server/", "Continuous Integration | Playwright Python": "https://playwright.dev/python/docs/ci", "Google SRE - Root Cause Analysis for Probing Incident": "https://sre.google/workbook/incident-response/"}, "date": "2027-01-01", "project": true}

## Recover the planner after losing the serving database

A learner has saved Grid twice. The latest revision contains a private note. The database disappears and restarting the API against fresh storage makes the health indicator turn green. Is the incident over? A successful ping proves the new database answers. It says nothing about the missing work or which account can see it. Recovery requires evidence from both the storage layer and a learner's workflow.

This exercise creates a local MERN application, fills it through a real browser, captures a logical MongoDB backup and stops its temporary database. A second application starts with a new empty MongoDB process. The drill restores only the supplied archive into that fresh process and verifies the task through authenticated browser sessions. No external connection string is accepted. Run the code exclusively in a disposable local directory with synthetic data.

## Write the incident contract first

The incident lead owns the release pause and recovery decision. A responder records when readiness first fails, keeps live and ready checks separate and verifies the backup point before proceeding. The verifier checks Mira's actual saved note and Leon's isolation. Use only task IDs, outcomes and timings in operational evidence. A real incident record should not contain note contents or credentials.

Set explicit acceptance criteria. The first application must serve a valid session and four synthetic records before the outage. The database stop must produce successful liveness and failed readiness. The replacement must initially be empty. Restore the four archived documents and verify their IDs and revisions. A new session must see the same Grid record, an unrelated account must be denied and the owner must be able to commit one further revision.

## Distinguish the three recovery signals

The first milestone is detection of dependency failure. The second is replacement readiness. The third is a verified read and write by the correct learner. Stop the recovery timer at that final milestone. The diagram highlights the dangerous gap between the second and third signals. A real service should remain isolated from ordinary users while the restore and integrity checks are incomplete.

```dot
"Browser writes four tasks" -> "Archive"
"Archive" -> "Stop old database"
"Stop old database" -> "Live 200 ready 503"
"Live 200 ready 503" -> "Fresh empty database"
"Fresh empty database" -> "Ready but empty" [label="200"]
"Ready but empty" -> "Restore archive"
"Restore archive" -> "Verify both owners"
"Verify both owners" -> "Commit revision 3"
```

## Worked example

The preparation journey creates Grid, Flex and Trees for Mira and Linear for Leon. A successful edit makes Grid revision two with note Mira updated. The other tab's stale edit must fail. Stop all further fixture writes while the dump runs. Record the four sorted documents in memory and keep the compressed archive in a temporary directory.

The first process loses its database. Check /live for 200 and /ready for 503. Close its client and listener. A distinct module instance builds a new local service with freshly generated sessions and empty storage. Before restoring, prove that its /ready returns 200 and its task count is zero. That observation explains why a readiness-only recovery rule would reopen the service too early.

After the restore, compare all four documents, sign in again as both learners and verify the original saved value. Mira changes the note to Recovered and saves revision three. Leon still cannot retrieve it. A lost update, changed owner or missing index should stop recovery. The exercise uses a controlled write freeze and no writes after the backup point, so it cannot estimate data loss for a continuously changing production system.

Use Node.js 26.7, npm 11.19, Python 3.12, MongoDB Database Tools 100.20.1 on PATH and an installed Chrome or Chromium. Install `npm install`, `python -m pip install playwright==1.66.1` and `python -m playwright install chromium`. The first run downloads MongoDB 8.3.16. A provided CHROME_BIN can select a local Chrome. The fixture passphrase is public and the only two accounts are Mira and Leon.

## Implementation

Use a fresh copy of `course/examples/devops-outage` or save all listed files with their relative paths in an empty directory. Run from a fresh copy. The timer reports local elapsed milliseconds separately on standard error. The stable output below reports verified phases only. The application variant exposes test handles within the local Node process so no public outage-control endpoint is needed. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
planner listening
planner isolation, editing, search, pages, conflict and logout passed
live 200 ready 503
planner listening
fresh ready 200, zero tasks
four records verified, search index present
Mira revision 3, Leon denied before and after
```

## Reading the result

The two module URLs create distinct server instances in this Node process. The original database really stops. The second one has a different working directory and connection. The drill checks for an empty target before importing and never overwrites a shared database. The API itself creates indexes at startup, so the final index assertion verifies availability, not whether the archive alone supplied that index. The backup chapter checks restoration into a separate namespace without startup-created indexes.

A green replacement with zero records is an intentionally observed intermediate state. If the restored count differs, inspect namespace selection and restore diagnostics before retrying in another clean destination. If counts match but Mira cannot read Grid, investigate owner mapping, the application query and index or schema compatibility. Keep the affected environment isolated while investigating.

Compare the recorded interval against a target only after documenting what it covers. Here it includes stopping MongoDB, detecting the outage, creating a new process, restoring data and completing a second browser session. It excludes initial installation and backup generation. A production exercise also needs actual infrastructure replacement, routing, authorization, stakeholder notification and independent backup storage.

## Interview questions

### Why check an empty replacement before restoring?

It proves the test is independent of the original storage and exposes the readiness-only failure mode. A populated target could hide omitted records or create conflicts.

### What does the post-recovery write demonstrate?

The service can read earlier state, enforce ownership, update a revision and return the new result. A read-only verification would miss failures in the write path.

### How would you handle writes accepted after the captured backup?

Identify the last consistent point, recover later changes through a verified log or replay mechanism and reconcile operation identities. Report the actual gap and avoid reopening conflicting writers until the authoritative state is known.

## Revision

Freeze or account for concurrent writes. Preserve a verified backup. Separate readiness from data recovery. Check identities, constraints and a fresh user write. Record time boundaries and remaining risks.
