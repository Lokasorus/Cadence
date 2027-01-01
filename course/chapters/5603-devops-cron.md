{"id": "devops-cron", "p": "devops", "g": "DevOps and testing", "module": "Kubernetes operations", "title": "Jobs CronJobs and retry policies", "level": "Intermediate", "tags": ["Prevent a retry from publishing yesterday's report twice", "Kubernetes operations"], "prerequisites": "Batch work and database uniqueness", "related": ["devops-worker-tests", "devops-pods"], "sources": {"Jobs | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/job/", "CronJob | Kubernetes": "https://kubernetes.io/docs/concepts/workloads/controllers/cron-jobs/", "sqlite3 — DB-API 2.0 interface for SQLite databases — Python 3.12.16 documenta": "https://docs.python.org/3.12/library/sqlite3.html"}, "date": "2027-01-01", "project": true}

## Prevent a retry from publishing yesterday's report twice

The nightly planner report has finished writing when the worker loses its connection. Kubernetes observes an unsuccessful exit and schedules another attempt. The user now sees two copies of the same report. A successful batch needs two different guarantees. The platform should attempt the work within a bounded window. The application should recognize a previously completed business operation.

A Job manages Pods that run to completion. A CronJob creates Jobs according to a schedule. A Job can retry failures using a backoff limit. An active deadline bounds elapsed execution time. A CronJob's starting deadline instead controls how late a scheduled start may be considered. A concurrency policy of Forbid suppresses overlap between Jobs managed by that same CronJob. It cannot guarantee a single attempt across retries, manual invocations and other schedulers.

## Choose the key before starting

Use the reporting day as a stable identity for one daily report. On retry, use the originally selected day even if midnight has passed. The sample CronJob is suspended and carries one fixed historical date so that manually launching twice targets the same period. Its command prints the intended identity. The companion executable exercises a publication ledger with a real SQLite uniqueness constraint.

The diagram places the failure just after commit. The scheduler knows only that the process failed. The second attempt consults the ledger and finds the effect already present.

```dot
"Scheduled day" -> "Job attempt 1"
"Job attempt 1" -> "Commit report"
"Commit report" -> "Acknowledgement lost"
"Acknowledgement lost" -> "Job attempt 2"
"Job attempt 2" -> "Existing key" [label="same day"]
```

## Worked example

The schedule denotes 02:00 UTC daily. A starting deadline of 600 seconds gives a ten-minute late-start window. Once created, a Job has a separate 180-second active deadline. With restartPolicy Never the failed Pod remains useful for diagnosis while the Job controller handles retries subject to its limits.

Use a fresh local kind cluster named cadence-lab with Kubernetes 1.35 for the optional commands. Confirm `kubectl config current-context` reports kind-cadence-lab. Run `kubectl apply -f lab.yaml` there. Finish with `kubectl delete -f lab.yaml --ignore-not-found` in that same lab. The suspended schedule creates no automatic runs. Launch one explicit example with `kubectl create job --from=cronjob/planner-day planner-once`. Inspect `kubectl logs job/planner-once` and `kubectl describe job planner-once`. Remove that manual Job with `kubectl delete job planner-once` before deleting the CronJob.

## Implementation

Use a fresh copy of `course/examples/devops-cron` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and put kubeconform 0.8.0 on PATH. Allow access to the Kubernetes 1.35.0 schemas for local validation. The separate cluster steps use kubectl 1.35 against an isolated disposable lab only. Use Node.js 26.7. SQLite is included with Python. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
lost acknowledgement
two days, two reports
```

## Reading the result

The transaction exits before the simulated connection failure. Moving the exception inside that block would test rollback, a different risk. A duplicate attempt affects zero rows. The next day creates a new record. This protects the database effect only. For email or object publication use an appropriate durable dispatch record and verify downstream idempotency.

Inspect Job conditions, termination codes and attempt logs before changing retry counts. A bad date remains bad across attempts. A transient connection failure may recover. Duplicate prevention matters in both cases.

## Interview questions

### Why keep a starting deadline and an active deadline?

A report might be obsolete if started late and still need a runtime bound when started on schedule. Measure both against the consumer's deadline.

### Does Forbid eliminate duplicate reports?

It constrains overlapping scheduled Jobs for one CronJob. It cannot deduplicate a retried write. Keep the business key stable.

### How would you allow corrected figures for a previous day?

Define a revision or explicit replacement policy. Compare the prior report version and record the correction, so retries of one revision remain safe.

## Revision

Separate schedule, start window, execution and retries. Deduplicate by business identity. Test a failure after the durable commit.
