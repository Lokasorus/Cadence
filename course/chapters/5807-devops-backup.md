{"id": "devops-backup", "p": "devops", "g": "DevOps and testing", "module": "Operations and reliability", "title": "Backups and restore drills", "level": "Advanced", "tags": ["Prove that an archive restores the right tasks and constraints", "Operations and reliability"], "prerequisites": "MongoDB collections, indexes and release recovery", "related": ["devops-database-isolation", "devops-release-recovery"], "sources": {"mongodump - Database Tools - MongoDB Docs": "https://www.mongodb.com/docs/database-tools/mongodump/", "mongorestore - Database Tools - MongoDB Docs": "https://www.mongodb.com/docs/database-tools/mongorestore/", "Backup Methods for a Self-Managed Deployment - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/backups/", "Unique Indexes and Duplicate Values - Database Manual - MongoDB Docs": "https://www.mongodb.com/docs/manual/core/index-unique/"}, "date": "2027-01-01", "project": true}

## Prove that an archive restores the right tasks and constraints

The nightly planner backup job exits successfully. A week later the team discovers the archive contains task records but a restored system permits duplicate revision entries. Counting files or checking a process status cannot prove the application will behave correctly after recovery. Rehearse the restore in an isolated target and verify the data contract through the database.

A logical dump captures documents and metadata for later reconstruction. Choose a consistent source point. This exercise pauses writes during the dump, then makes a known change afterward. A live production database needs a strategy appropriate to its topology, write workload and consistency requirements. An arbitrary dump of several changing collections can describe different points in time.

## Establish what should return

Create a unique compound index on owner and title. Two different owners may each have Grid. The same owner cannot insert it twice. Store a known revision and capture an archive before updating it. Restore into a different database namespace so the original remains available for comparison. Verify document equality against the snapshot, inspect the index and exercise its rejection behavior.

The diagram shows a fork at the backup instant. The restored branch should contain the earlier value. The live branch should keep its later update. A comparison against the current source alone would incorrectly classify expected changes after the backup as corruption.

```dot
"Grid revision 1" -> "Consistent archive"
"Consistent archive" -> "Restore namespace" [label="mongorestore"]
"Grid revision 1" -> "Source revision 2" [label="later update"]
"Restore namespace" -> "Verify revision 1"
"Verify revision 1" -> "Reject duplicate"
```

## Worked example

Suppose the last verified backup point was 09:00 and an incident happened at 09:12. Recovering just that point leaves up to twelve minutes of subsequent changes missing in this scenario. A five-minute recovery point objective would require a more recent source of recovery. A recovery time objective concerns how long restoration and verification may take after the incident. Measure the entire process, including application checks.

Install MongoDB Database Tools 100.20.1 with mongodump and mongorestore on PATH. The code starts its own synthetic MongoDB 8.3.16 process on loopback. It creates the archive in a new temporary directory and maps planner_source.tasks to planner_restored.tasks. No existing server URI is accepted.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/devops-backup`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks. The first run downloads and caches MongoDB 8.3.16 for your platform and can require substantial disk space and network access. The program starts a real disposable database on loopback and stops it in cleanup. Allow extra time for the first run. Output below excludes download progress.

@@project

```text
source revision 2, restored revision 1
two owners preserved, duplicate rejected
```

## Reading the result

A successful archive size check is an early diagnostic. The stronger evidence is a read from the restored namespace and an actual failed duplicate insert. If the index is absent, investigate the selected namespace, index restore errors and tool compatibility. If the restored revision is two, check that the code really read from the restore target and that snapshot timing is correct.

The lab uses separate logical namespaces on the same temporary server. This avoids overwriting the source but does not test a lost machine. For operational recovery use an independent destination, protect archives and access permissions and rehearse restoring the entire service against its time budget.

## Interview questions

### Why preserve the source during a drill?

It provides an independent comparison and avoids damaging the only usable data. Validate the new target before any traffic change.

### Does a successful restore command prove completeness?

Inspect records, metadata and application behavior. A namespace filter or an ignored index error can leave an incomplete service even when some data is present.

### How would you reduce an unacceptable recovery gap?

Choose a backup and point-in-time recovery method appropriate for the database topology, verify its restore chain and measure data loss using known writes around a simulated incident.

## Revision

Define the backup point. Restore into a separate target. Verify actual records and constraints. Measure recovery time and data loss independently.
