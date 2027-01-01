{"id": "devops-release-recovery", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "Design a release pipeline with recovery", "level": "Advanced", "tags": ["Rehearse a release that must be reversed", "Continuous delivery and infrastructure"], "prerequisites": "Planner CI, canaries and migration compatibility", "related": ["devops-pipeline", "devops-compatible-data", "devops-blue-green", "devops-canary"], "sources": {"Ensuring rollback safety during deployments | AWS Builder Center": "https://aws.amazon.com/builders-library/ensuring-rollback-safety-during-deployments/", "Google SRE - Canary Release: Deployment Safety and Efficiency": "https://sre.google/workbook/canarying-releases/", "Google SRE: Role of Release Engineer and Best Practices": "https://sre.google/sre-book/release-engineering/", "Image digests | Docker Docs": "https://docs.docker.com/dhi/core-concepts/digests/"}, "date": "2027-01-01", "project": true}

## Rehearse a release that must be reversed

A planner candidate passes the build, signs in successfully and serves its readiness endpoint. The first release window then shows a sharp increase in failed task requests. The on-call engineer has an older package but needs to know three things quickly. Which bytes were serving before the switch, can they still read the current tasks and how will the team verify recovery?

Design those answers into the pipeline. Keep a record of the active identity before any traffic change. Build once and evaluate the exact candidate in staging. Require a passing technical check, an explicit release decision and a successful compatibility test for the previous version. Store the fallback artifact independently of a mutable tag. If any prerequisite fails, leave the existing route unchanged.

## Use a release journal

The local lab has an artifact directory, a routing file and a journal. Tiny Python planner readers stand in for two application builds. Each is a complete executable with a read-only task interface. The new version can read label while the previous version requires title. A dual-field fixture allows both to run. The release command validates the bytes, starts each reader in a fresh process and compares its result with an expected task before routing a canary.

During a ten-minute canary evaluation compare candidate and control failures against the supplied policy. If evidence is insufficient or harm exceeds the limit, remove candidate exposure. A verified fallback must read the same data successfully after the switch. Record the reason for the change and keep the release blocked until the underlying issue is understood.

The diagram distinguishes an early compatibility failure from an adverse signal after partial exposure. The first leaves the old route untouched. The second requires a recorded reversal and a post-recovery check.

```dot
"Tested candidate" -> "Verify both readers"
"Verify both readers" -> "Block" [label="old cannot read"]
"Verify both readers" -> "Five percent" [label="compatible"]
"Five percent" -> "Observe window"
"Observe window" -> "Restore previous" [label="harm or no signal"]
"Restore previous" -> "Read task again"
"Observe window" -> "Promote" [label="passes policy"]
```

## Worked example

The old package reads Grid from title and the candidate reads Grid from label. Stage a document containing both. The control reports 95 failures in 19,000 requests. The candidate reports 20 in 1,000. The rates differ by 1.5 percentage points. With a reversal threshold of one percentage point the route returns to the original package. The final read must still return Grid.

Repeat in a fresh simulation with only six failures among the 1,000 candidate attempts. The 0.1 percentage point gap passes the exercise's simplified gate. A third scenario removes title before promotion. Even when the canary numbers look favorable, that incompatible document blocks the rollout before it starts. A final case replaces the candidate bytes after review to check the integrity gate.

These counts are synthetic observations, not traffic measurements. A production policy also needs performance, privacy, saturation and correctness guardrails, independent approvals and controlled expansion between stages.

## Implementation

Use a fresh copy of `course/examples/devops-release-recovery` or save all listed files with their relative paths in an empty directory. The implementation uses only the Python standard library. The runner stages only the two supplied trusted reader scripts under a fresh temporary root. It never invokes a cloud service, edits real routing or executes downloaded artifacts. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
(20, 1000) reversal
(6, 1000) promoted
(0, 0) reversal
(15, 1000) reversal
incompatible fallback, absent approval and changed bytes blocked
```

## Reading the result

The test writes a new routing document and replaces the old one on the same filesystem. Its journal records intended actions first. A crash between journal and replacement could leave them inconsistent. A real coordinator must reconcile observed routing with intended transitions and serialize concurrent release decisions. The local model assumes a single writer and inspects the final route.

The reader smoke tests prove compatibility with the supplied record. They cannot prove every migration safe. Include historical snapshots, concurrent writes, deletion semantics and mixed-version workers in a production rehearsal. A broken live fallback should trigger incident escalation and controlled recovery instead of another blind switch.

A real release report should contain the source revision, artifact identities, chosen environment, approver, timestamps, sample sizes, decision rule, observed change, recovery verification and follow-up owner. Protect these records from unauthorized changes. The lab uses temporary files and removes them automatically.

## Interview questions

### Why verify the old reader before a canary?

An incompatible rollback target leaves no tested way back. Block the change or establish a compatible fallback first. Repeat verification after recovery because new writes can change compatibility.

### What should happen when the metrics pipeline fails?

Stop expansion. This exercise restores the known route on inadequate evidence. For a real release define the safe action, an independent health signal and the maximum time to wait in advance.

### How would you make a retry of the release controller safe?

Give the release a stable identity, compare expected and observed route generations, journal each action and retry only unapplied transitions. Recheck that the fallback bytes and stored data still satisfy the recovery contract.

## Revision

Preserve the previous artifact. Verify forward and backward reads. Gate exposure on evidence. Reverse on defined signals and recheck the user operation. Reconcile journal and actual routing.
