{"id": "devops-artifacts", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "Caching and artifact retention", "level": "Intermediate", "tags": ["Know what can disappear between runs", "Continuous integration"], "prerequisites": "Dependency locks and job workspaces", "related": ["devops-build-cache", "devops-jobs"], "sources": {"Dependency caching reference - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching", "Store and share data with workflow artifacts - GitHub Docs": "https://docs.github.com/en/actions/how-tos/writing-workflows/choosing-what-your-workflow-does/storing-and-sharing-data-from-a-workflow", "GitHub - actions/upload-artifact · GitHub": "https://github.com/actions/upload-artifact", "GitHub - actions/setup-node: Set up your GitHub Actions workflow with a specif": "https://github.com/actions/setup-node", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Know what can disappear between runs

A test job creates a JSON summary and another job needs it for review. The team stores it under a reusable cache key. One morning the summary describes yesterday's branch. Later a cold runner produces no summary at all. The file was an output of one run. Treating it as reusable input lost its identity.

A cache accelerates work that can be repeated from declared inputs. An npm download cache may avoid transferring the same package archives again. A cold build must still be correct. An artifact is a named output associated with a run. A later job can request that artifact and inspect it. Missing required output should fail visibly. Retention determines how long investigation is possible.

## Choose what to preserve

The workflow uses setup-node's npm caching and explicitly selects the lock file. It installs the locked dependencies on hits and misses. The fixture deliberately has no third-party dependencies so the exercise also works offline with local tools. Its small report carries the exact revision that produced it. The upload names the run and attempt to distinguish a rerun of the same commit.

Follow the two paths. The upper input can be rebuilt at any time. The lower file is evidence. Retain only the small summary for the review period and exclude local configuration and unrelated workspace contents.

```dot
"Lock file" -> "Download cache"
"Download cache" -> "npm ci" [label="optional hit"]
"Lock file" -> "npm ci" [label="cold"]
"npm ci" -> "Check tasks"
"Check tasks" -> "summary.json"
"summary.json" -> "Run artifact" [label="7 days"]
```

## Worked example

At revision r1, one of two tasks is complete. A second run changes only the label of the revision to r2. Both runs have the same lock file and the same numerical result. A correct report must nevertheless name r2 after the second run. Test that distinction directly.

Assume 12 runs per day, a two MiB diagnostic bundle per run and seven days of retention. With uniform sizes and immediate expiry the rolling total is about 168 MiB. This estimate excludes reruns, varying compression and service overhead. Choose a review window that covers the team's incident response delay.

## Implementation

Use a fresh copy of `course/examples/devops-artifacts` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Use npm 11.19 and Node.js 26.7. The check writes only to the disposable project. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
r1 1 2
r2 1 2
```

## Reading the result

The exercise verifies offline installation, report generation and the workflow contract. It does not measure a hosted cache hit or upload an artifact. If generation fails, a stale local file may still exist. The default step dependency prevents uploading it after that failure. A reporting step configured to run regardless would need to check provenance first.

If a cache miss breaks a build, look for an undeclared dependency or unavailable package source. If an artifact is absent, inspect the producing step, selected path, upload result and expiry. Regenerate from the exact source if possible and label that replacement clearly.

## Interview questions

### What does npm caching save here?

It targets package manager downloads. The fixture has no external packages and demonstrates correctness without a hit. Measure benefits on a real dependency graph.

### Should a required report live in a cache?

A report belongs to a specific run. Upload it as an artifact and verify its revision. A cache can be evicted or restored under a different matching policy.

### How would you choose retention for large browser traces?

Keep small summaries longer and restrict detailed traces to failed synthetic cases. Estimate storage using actual volume, review privacy and verify that an incident can still be investigated before expiry.

## Revision

Recreate cacheable inputs. Preserve identified outputs. Always run the locked install. Budget evidence retention and test missing-file behavior.
