{"id": "devops-promotion", "p": "devops", "g": "DevOps and testing", "module": "Continuous delivery and infrastructure", "title": "Environment promotion and gates", "level": "Intermediate", "tags": ["Bind a staging decision to the release candidate", "Continuous delivery and infrastructure"], "prerequisites": "CI job dependencies and release identity", "related": ["devops-delivery", "devops-artifacts"], "sources": {"Deployments and environments - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments", "Secure use reference - GitHub Docs": "https://docs.github.com/en/actions/reference/security/secure-use", "Using jobs in a workflow - GitHub Docs": "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-jobs", "Store and share data with workflow artifacts - GitHub Docs": "https://docs.github.com/en/actions/how-tos/writing-workflows/choosing-what-your-workflow-does/storing-and-sharing-data-from-a-workflow", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Bind a staging decision to the release candidate

Mira verifies a planner candidate in staging. Before approval a second commit moves the main branch. The release job checks out the latest main and installs a different build. Reviewers approved a user experience that no longer corresponds to the proposed bytes. Prevent this by promoting an identified candidate through every gate.

An environment groups a deployment target with its controls. In GitHub Actions a job referencing an environment must satisfy the configured protection rules before proceeding. Declaring an environment in YAML does not itself configure reviewers. Configure required reviewers and branch restrictions separately where available. A repository with no relevant protection can run a named job immediately.

## Move evidence between jobs

This rehearsal builds a small planner settings artifact and computes its digest. The staging job downloads it, verifies the bytes and checks the allowed page size. The final job waits for both the build and staging jobs. It downloads the original artifact again and checks the digest exported by the build. No branch lookup or rebuild occurs at approval time.

The diagram draws a direct path from build to the final job because job outputs are available through direct dependencies. The protected environment supplies an independent release decision. The workflow ends with local verification on a runner and has no infrastructure credentials or external deployment command.

```dot
"Build settings" -> "Artifact"
"Artifact" -> "Staging test"
"Staging test" -> "Environment gate" [label="pass"]
"Build settings" -> "Final check" [label="expected digest"]
"Environment gate" -> "Final check" [label="approval"]
"Artifact" -> "Final check" [label="same bytes"]
```

## Worked example

Suppose the artifact contains a page size of 20. Staging accepts values from one through 50. A second package with 30 would independently satisfy that rule, yet it must fail the original integrity comparison. Rebuilding after approval could silently select that second package. The local script proves the difference using the two JSON documents.

To exercise hosted waiting in a separate practice repository, first configure the environment planner-review with a required reviewer if the repository supports it. Place the workflow on the default branch and run it manually. Verify the environment policy independently. The final job checks the file only. Remove the lab workflow and any practice environment you created after the exercise.

## Implementation

Use a fresh copy of `course/examples/devops-promotion` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
20 approved bytes True
30 approved bytes False
```

## Reading the result

The configuration check establishes the dependency graph and transfer names. The local digest comparison shows why a valid replacement still fails. It cannot prove hosted approval settings, artifact availability or the trustworthiness of the build itself. A reviewer should inspect the originating revision and test evidence alongside the digest.

If review takes longer than the artifact's retention, fail closed. A later rebuild should have its own evidence. If several runs wait simultaneously, serialize promotion per target and verify the currently deployed version before replacing it. An older approval arriving late should never silently revert newer work.

## Interview questions

### Why download twice?

Each job has its own workspace. Both retrieve the same identified build output. Rebuilding in the second job could select different dependencies or source.

### Does an environment name guarantee a manual gate?

It selects a configuration. Verify actual protection rules, supported features and who may approve. A name alone says nothing about enforcement.

### How would you handle a stale approval?

Compare candidate, target and current deployed revision with the recorded decision. Cancel superseded requests and require new evidence if the context has changed.

## Revision

Transfer the artifact and identity explicitly. Separate staging evidence from approval. Check protection and retention settings. Refuse silent substitutions.
