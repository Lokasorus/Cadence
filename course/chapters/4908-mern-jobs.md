{"id": "mern-jobs", "p": "mern", "g": "MERN full stack", "module": "Full stack integration", "title": "Background jobs and notifications", "level": "Advanced", "tags": ["Turn a slow report into a retryable background job", "Full stack integration"], "prerequisites": "Promises, polling, effect cleanup and idempotency", "related": ["mern-conditional", "mern-retry"], "sources": {"Idempotent jobs | BullMQ": "https://docs.bullmq.io/patterns/idempotent-jobs", "IETF · RFC9110": "https://www.rfc-editor.org/rfc/rfc9110.html", "Timers | Node.js v26.15.1 Documentation": "https://nodejs.org/api/timers.html"}, "date": "2027-01-01", "project": true}

## Turn a slow report into a retryable background job

A learner requests a study report. Building it inside the original request risks a proxy timeout and leaves the learner uncertain whether anything happened. Accept the command, provide an address for its status and perform the work separately. The browser can observe progress without holding the creation response open.

A job has an identity and a state such as queued, running, ready or failed. A worker claims a job and attempts its operation. A transient failure can be retried under a bounded policy. The worker should be idempotent because acknowledging a completed operation can itself fail. Here the stable operation key identifies one demo report, and a second request returns the existing status resource.

## Separate command, work and observation

The server simulates a queue with timers and a single process. The first attempt deliberately fails before producing an output. A second attempt succeeds. The UI polls one status URL and schedules the next read only after the preceding response has been consumed. This prevents a slow network from piling up overlapping reads. A ready state is the visible notification. No email or push service is involved.

```dot
"POST export" -> "202 and location" [label="accept"]
"202 and location" -> "Attempt 1" [label="queued"]
"Attempt 1" -> "Attempt 2" [label="retry once"]
"Attempt 2" -> "Ready" [label="one result"]
"Status GET" -> "Ready" [label="notify UI"]
"Repeat POST" -> "Ready" [label="same key"]
```

## Worked example

Select Queue export once. The service creates one job and replies with Location /api/jobs/demo. The first timer advances the attempt count to one and schedules a retry. The next attempt advances it to two and marks the job ready. Polling stops and the UI reports two attempts. A repeat click checks the same job again. The diagnostic endpoint counts creations and must still report one.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-jobs`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished.

@@project

```text
No export
```

## Reading the result

The test verifies two attempts for one accepted job. It does not execute a production queue or create an actual file. Closing the page stops this observer while the server can continue. Restarting the server loses the simulated queue. A long-running service should persist job states and use a durable worker, retry limits and ownership checks on status and download endpoints.

The short polling delay keeps the local experiment fast. For real users apply a longer server-guided delay or subscribe to state changes. The iteration cap limits polls but does not bound one stalled network call. Use request deadlines as well.

## Interview questions

### Why use 202 for a queued job?

It acknowledges acceptance without promising completion. Return a durable identifier so clients can later distinguish ready, failed and missing jobs.

### What must be unique in a shared planner?

Include the authorized owner, report parameters and intended period or operation ID. A global demo key would combine unrelated requests. Preserve that identity across retries.

### When should a worker stop retrying?

Retry only recoverable errors within a defined budget. A permanent input error needs actionable failure information. Monitor exhausted jobs and protect notification delivery from duplicate effects.

## Revision

Acknowledge acceptance, observe status separately and test multiple attempts against a single logical job. State what survives a process restart.
