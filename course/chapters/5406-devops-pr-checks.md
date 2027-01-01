{"id": "devops-pr-checks", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "Pull request quality checks", "level": "Intermediate", "tags": ["Keep a required check meaningful when a dependency fails", "Continuous integration"], "prerequisites": "CI graphs and protected branches", "related": ["devops-jobs", "devops-ci-permissions"], "sources": {"About protected branches - GitHub Docs": "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches", "Evaluate expressions in workflows and actions - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/expressions", "Events that trigger workflows - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows", "Workflow syntax for GitHub Actions - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Keep a required check meaningful when a dependency fails

A change to the planner's pagination passes the formatting job but breaks the last page. The repository requires a job called Verify. A well-intentioned change makes Verify depend on both formatting and tests. When tests fail, the runner can skip Verify. A skipped job may be accepted by a required check rule. The name alone is a weak guarantee unless its underlying behavior is explicit.

A pull request quality check should answer a precise question about the revision proposed for integration. Here the source must compile and the pagination assertions must pass. Both checks are mandatory. The final job inspects their results directly. It runs even when a dependency fails and accepts only two successes. Failure, skipping and cancellation should never produce a positive approval from this policy.

## Keep the check discoverable

Choose one stable, unique display name for the gate. Configure that name as a required check only in a practice repository after the workflow has run. The YAML defines the job, while repository rules determine whether the result blocks a merge. Workflows skipped completely because of an event filter cannot report a gate result. Include the merge group event when testing a merge queue.

The two incoming arrows carry result strings. The gate has no checkout because its decision needs only the dependency metadata. Its condition lets it evaluate a failed upstream job. Cancelling a whole run can still prevent execution, so absence of evidence should prompt investigation.

```dot
"Compile" -> "Planner quality" [label="result"]
"Behavior" -> "Planner quality" [label="result"]
"Planner quality" -> "Pass" [label="two successes"]
"Planner quality" -> "Fail" [label="other result"]
```

## Worked example

For a page size of two, five items require three pages. Floor division by two would produce two. That implementation still compiles. The behavior job catches it and the final gate should receive success and failure. The policy must return a nonzero exit status.

Four possible outcomes per prerequisite produce sixteen pairs. Exactly one pair should pass. The local test runs the same gate script for every pair and confirms the expected result, including failure paired with skipped and two cancellations.

## Implementation

Use a fresh copy of `course/examples/devops-pr-checks` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
16 combinations, 1 accepted
```

## Reading the result

The local exercise executes the Python decision code in fresh child processes. It does not configure branch rules or reproduce hosted cancellation scheduling. Inspect the actual job name and reporting application when configuring a practice repository. Duplicate names across workflows make required results ambiguous.

A mandatory job should remain focused. Adding unreliable external service calls can delay every contributor. Use deterministic fixtures for the required path and run separate, visible integration checks for risks that need live dependencies. Preserve failure output so a reviewer can tell a product defect from a runner outage.

## Interview questions

### Why require a stable gate name?

A renamed or filtered workflow can leave the required result missing. Coordinate rule changes with workflow changes and check a real proposal in the practice repository.

### Does always mean the test passed?

It controls whether the job is eligible to run after earlier results. The script still needs to reject unsuccessful prerequisites. Test cancellation explicitly.

### How would you add an optional experiment?

Keep it separate from the required results, show its status and define when it will become mandatory. If it guards an essential release invariant, fix its reliability before treating it as optional.

## Revision

Separate job execution from merge policy. Produce one stable decision. Accept explicit success for every mandatory check. Test the full outcome table.
