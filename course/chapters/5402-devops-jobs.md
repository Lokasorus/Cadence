{"id": "devops-jobs", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "Jobs steps and dependencies", "level": "Beginner", "tags": ["Build a job graph with a single release decision", "Continuous integration"], "prerequisites": "Workflow events and process exit codes", "related": ["devops-triggers", "devops-shell"], "sources": {"Using jobs in a workflow - GitHub Docs": "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-jobs", "Workflow syntax for GitHub Actions - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax", "Workflow commands for GitHub Actions - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-commands", "Contexts reference - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/contexts", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Build a job graph with a single release decision

A pull request starts an API test and a UI build. A third job packages the frontend immediately and reports success before either test finishes. YAML order looked like an execution plan. The runner treated the three jobs as independent because no dependencies connected them.

A step is one action or command within a job. Steps share the job's workspace and run in sequence. Each ordinary run command starts a fresh shell, so a shell variable in one command does not automatically appear in another. A job groups steps on a runner. Separate hosted jobs should assume separate machines. Pass small values through declared outputs and transfer files through artifacts.

## Express prerequisites with edges

The needs field makes one job depend on named jobs. By default a failed prerequisite prevents dependent work from proceeding. A diagnostic job may need to run despite a failure, but a package approval should require explicit success. Keep diagnostics and approval separate.

The diagram uses two roots. The catalogue job verifies the page count and exports it through a named step output. A separate API job checks the minimum response fields. A final gate job consumes the small count only when both prerequisites succeed. No artifact transfer is needed for a single integer.

```dot
"Catalogue" -> "Gate" [label="pages 3"]
"API check" -> "Gate" [label="success"]
"Gate" -> "Passed" [label="both green"]
"Failed API" -> "Gate skipped" [label="default"]
```

## Worked example

Suppose catalogue takes 40 seconds, API takes 25 seconds and the final gate takes five seconds. With separate available runners, the first two overlap. The longer path takes 45 seconds. Running everything in sequence takes 70 seconds. Total billed runner work can still be about 70 seconds before provisioning overhead.

For the failure drill remove the API job from the gate's needs list. That workflow can still be syntactically valid. The independent policy check must fail because a broken API could now be ignored. Restore the list and then try an unknown name to see a different class of error.

## Implementation

Use a fresh copy of `course/examples/devops-jobs` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
critical seconds 45 runner seconds 70
omitted and unknown prerequisites detected
```

## Reading the result

The critical path is the longest dependency chain in time. The model assumes simultaneous starts for jobs whose prerequisites have completed. A limited runner pool or a queue can increase elapsed time. Inspect actual queue and execution timestamps before deciding where to optimize.

A missing dependency name is detectable by the workflow checker. An intentionally omitted edge requires knowledge of the release policy. The output reference passes through step, job and downstream environment scopes. If the final comparison sees an empty value, inspect each mapping. Discard the practice workflow after the exercise.

## Interview questions

### Can two steps in one job share files?

Yes, in the job workspace. A separate hosted job should explicitly download an artifact or recreate its inputs.

### Why can a fast gate still be the wrong gate?

It may have finished without waiting for a required test. Compare its needs list against the required checks and test a failing prerequisite.

### How would you add failure diagnostics safely?

Give the reporting job an explicit failure-aware condition and restrict its permissions. Keep release work dependent on successful tests. A successful log upload must never override the underlying failure.

## Revision

Use steps for one workspace. Use dependencies between jobs. Export small values explicitly. Validate both graph syntax and the intended approval policy.
