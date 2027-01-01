{"id": "devops-triggers", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "CI events and workflow triggers", "level": "Beginner", "tags": ["Decide exactly when a change deserves a CI run", "Continuous integration"], "prerequisites": "Branches, commits and pull requests", "related": ["devops-git", "devops-boundaries"], "sources": {"Events that trigger workflows - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows", "Workflow syntax for GitHub Actions - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax", "About protected branches - GitHub Docs": "https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Decide exactly when a change deserves a CI run

A planner developer opens a pull request and sees two almost identical checks. A colleague edits a test fixture and sees none. Both teams wrote valid YAML. The mistake was in the events selected. Continuous integration means integrating changes frequently and checking the combined result automatically. The decision to start those checks is itself a policy worth testing.

A workflow is a YAML document stored under .github/workflows in a repository. An event is a change or request that can start it. A push can describe the branch receiving a commit. For a pull request the branches filter selects the target branch. Activity types narrow the pull request events further. A new commit on an existing pull request produces a synchronize event.

## Choose a useful boundary

For this private practice repository verify changes proposed to main and verify the actual main branch after updates. Ignore an ordinary feature-branch push when there is no matching event. Include ready_for_review so a transition out of draft can produce a run. This policy also checks draft openings. Add a separate job condition if those should have a different treatment.

The diagram has two paths to the same small smoke test. A merge may generate a later push to main with a different revision. That second run checks a distinct integration point. Do not confuse a missing workflow with a successful check.

```dot
"Feature push" -> "No run" [label="other branch"]
"PR to main" -> "Activity filter"
"Activity filter" -> "Smoke test" [label="synchronize"]
"Push to main" -> "Smoke test" [label="main"]
"PR to release" -> "No run"
```

## Worked example

Consider six inputs. A push to feature is outside the rule. An opened request from feature to main qualifies. An update to the same proposal qualifies. A closed request is outside the selected activity set. A request against release also falls outside it. Finally a push to main qualifies. Three runs should be selected.

The test parses the quoted on key as a string even in YAML parsers with older boolean rules. It evaluates only the exact branch and activity lists used here. A workflow with negated patterns or path globs would need a richer model.

## Implementation

Use a fresh copy of `course/examples/devops-triggers` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
selected [2, 3, 6]
unknown trigger rejected
```

## Reading the result

The local check validates the file with actionlint and deliberately introduces a misspelled event. It then checks the intended selection table. On a hosted run the smoke command verifies that five results at two per page need three pages. It has no checkout or dependency requirements. Replace that narrow check with real repository tests as the workflow grows.

If a required check never appears, compare the payload's base branch and activity with the workflow filters. A workflow skipped by branch or path rules can leave required checks pending. A stable required job with explicit handling of irrelevant changes avoids that ambiguity. Remove the example workflow from the practice repository after the exercise.

## Interview questions

### What branch does a pull request filter inspect?

It inspects the target. If the source branch matters as well, add an explicit condition based on the head reference.

### Why run checks again on main?

The integrated revision may differ from the proposal. Verify the revision actually accepted. A merge queue may also require a merge group event.

### How would you reduce duplicate runs without losing required evidence?

Choose events by integration boundary and cancel superseded checks for the same proposal when safe. Preserve relevant main runs and ensure the branch rule still receives a definitive required result.

## Revision

Specify event, target and activity. Test both inclusions and exclusions. Inspect the actual revision and required check status before declaring CI healthy.
