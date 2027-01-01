{"id": "devops-ci-permissions", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "Protected configuration and minimal permissions", "level": "Intermediate", "tags": ["Give a pull request exactly the access it needs", "Continuous integration"], "prerequisites": "GitHub events and process configuration", "related": ["devops-triggers", "devops-environment"], "sources": {"Secure use reference - GitHub Docs": "https://docs.github.com/en/actions/reference/security/secure-use", "Use GITHUB_TOKEN for authentication in workflows - GitHub Docs": "https://docs.github.com/en/actions/how-tos/security-for-github-actions/security-guides/automatic-token-authentication", "Store information in variables - GitHub Docs": "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-variables", "GitHub - actions/checkout: Action for checking out a repo · GitHub": "https://github.com/actions/checkout", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Give a pull request exactly the access it needs

A contributor changes the planner's page size calculation. Running the proposed code needs a copy of the repository and a sample page size. The old workflow also supplies credentials used to publish a release. Every dependency and command in that job is now inside the release trust boundary. Remove the publishing capability from this test entirely.

Separate four inputs. The job token lets the workflow perform permitted operations against GitHub. Ordinary environment variables carry values such as a page size. Secrets are protected values that should reach only a step that genuinely needs them. An environment with protection rules can gate a separate deployment job. A variable named production does not create that gate. Keep confidential values out of files that tests print or upload.

## Draw the trust boundary

Start with an empty workflow permission set. Give the verification job contents read so checkout can obtain the source. Disable persistent checkout credentials. Run on a disposable hosted runner using the pull request event. The sample deliberately asks for no secrets, so the same test logic works for a proposal from a fork with limited access.

The diagram ends at a test result. A later deployment would need its own reviewed source, approved environment and narrowly scoped identity. Pin the checkout action to a reviewed commit and revisit it when updating dependencies. A pinned action does not make unreviewed application code safe to run with privileged credentials.

```dot
"Proposed revision" -> "Read source" [label="contents read"]
"Read source" -> "Check page size" [label="no persisted token"]
"Public fixture" -> "Check page size" [label="20"]
"Check page size" -> "Pass or fail"
"Release identity" -> "Separate approval" [label="outside CI"]
```

## Worked example

Use a page size of 20 with 41 lessons. Two pages hold 40 rows and a third holds one. A blank value is an invalid configuration. So is a page size of zero. The checker prints a fixed diagnostic without echoing the raw environment. A test can observe the failure without collecting unrelated settings.

Now change the job's permission from read to write in memory. Both values are syntactically legal. The project's local policy rejects the second because no step writes repository contents. The mutation is never submitted to GitHub.

## Implementation

Use a fresh copy of `course/examples/devops-ci-permissions` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
3 pages, invalid inputs rejected
write permission rejected
```

## Reading the result

The policy function checks this exact workflow shape. A text search for secrets is an educational guard against a simple edit. It cannot audit arbitrary actions, reusable workflows or indirect configuration. Review dependencies, runner trust and actual effective permissions. Repository and organization settings may further restrict a run.

When checkout fails inspect the resource and identity involved before changing permissions. A missing repository path or revision is different from a denied read. Keep deployment separate instead of adding a publisher credential to the test job. This exercise creates no remote resources.

## Interview questions

### Is PAGE_SIZE a secret?

It is ordinary configuration here. If a value grants access or reveals confidential data, give it a protected channel and limit its lifetime.

### Why disable persisted checkout credentials?

Later commands do not need authenticated Git operations. Removing the retained credential reduces unnecessary access. The job's token permissions still need review.

### How would you test a feature that normally calls a private service?

Use a controlled substitute for untrusted proposals. Run a separate integration job with reviewed code, a disposable environment and a limited identity when the real boundary must be checked.

## Revision

List operations before granting permissions. Separate public inputs from protected values. Keep release credentials outside proposal tests and inspect effective access.
