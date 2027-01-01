{"id": "devops-reports", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "Test reports and failure diagnostics", "level": "Intermediate", "tags": ["Keep a useful report when the test command fails", "Continuous integration"], "prerequisites": "Python assertions and job results", "related": ["devops-artifacts", "devops-pr-checks", "devops-browser-ci"], "sources": {"Store and share data with workflow artifacts - GitHub Docs": "https://docs.github.com/en/actions/how-tos/writing-workflows/choosing-what-your-workflow-does/storing-and-sharing-data-from-a-workflow", "GitHub - actions/upload-artifact · GitHub": "https://github.com/actions/upload-artifact", "Evaluate expressions in workflows and actions - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/expressions", "Workflow commands for GitHub Actions - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Keep a useful report when the test command fails

A planner test fails in CI. The only visible evidence says exit code one. The job would normally upload a report in the next step, but the runner skips ordinary later steps after a failure. Changing the test command to always return zero makes the upload happen and destroys the gate. Keep the test verdict and evidence collection independent.

A test report records the case name, observed result and the expectation that was violated. A diagnostic artifact is a retained copy that lets another person inspect those details after the workspace disappears. This example writes small JSON records. It deliberately limits the contents to public numeric fixtures. Real traces can include URLs, screenshots and request bodies. Limit collection, access and lifetime accordingly.

## Preserve the original exit status

Run every case, write the file, then raise a failing exit status if any comparison disagrees. A reporting step guarded by an explicit success-independent condition can still run after failure. Here cancellation stops collection. If the process exits before producing JSON, a required file check should flag missing evidence. Inspect the original step as well as the uploader.

Follow the two arrows from the completed report. Upload success indicates that evidence was preserved. Test failure continues to determine the job outcome. A separate workflow summary can display the short result without publishing entire logs.

```dot
"Run three cases" -> "Write JSON"
"Write JSON" -> "Test exits 1" [label="mismatch"]
"Write JSON" -> "Upload" [label="unless cancelled"]
"Test exits 1" -> "Job failed"
"Upload" -> "Review evidence"
```

## Worked example

The planner shows two cards per page. Empty input expects zero pages, two cards expect one and three expect two. A faulty floor division gives zero, one and one. The partial case is the only mismatch. The negative test executes this defect in a subprocess, reads the report even though the process failed, and verifies the exact expected and actual values.

Run `python report.py broken` to inspect the failure by hand. Open report.json before running `python report.py` again. The second run replaces the file and should report zero failures.

## Implementation

Use a fresh copy of `course/examples/devops-reports` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
failed 1
failed 0
```

## Reading the result

The checker deletes the disposable previous report before each attempt. Otherwise an early crash might leave a stale file whose contents look plausible. For parallel jobs give each shard a distinct artifact name and record which shards were expected. A passing aggregate with a missing shard is incomplete evidence.

The local output includes failed 1 as an intentional negative control. The wrapper succeeds only after reading both the broken and corrected reports. The example tests the reporting path locally. The upload step requires an Actions runner.

## Interview questions

### Why collect evidence after a failure?

That is when the diagnostic data has the most value. Restrict collection to known files. An unexpected crash might require a separate bounded log.

### What does a missing report suggest?

The runner may have failed before the writer, changed directories or written elsewhere. Check the first error and compare the producer and upload paths before changing test thresholds.

### How would you combine five parallel reports?

Record expected shard identities, validate each schema and revision and flag duplicates or absence. Preserve each original failure and report incomplete coverage separately from failing assertions.

## Revision

Write evidence before exit. Preserve the failure status. Collect diagnostics independently. Verify the failing case and reject stale reports.
