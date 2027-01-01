{"id": "devops-matrix", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "Build matrices and runtime versions", "level": "Intermediate", "tags": ["Find out which runtime combinations really passed", "Continuous integration"], "prerequisites": "CI jobs and Node.js scripts", "related": ["devops-jobs", "mern-node-modules"], "sources": {"Running variations of jobs in a workflow - GitHub Docs": "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/run-job-variations", "GitHub - actions/setup-node: Set up your GitHub Actions workflow with a specif": "https://github.com/actions/setup-node", "Building and testing Node.js - GitHub Docs": "https://docs.github.com/en/actions/tutorials/build-and-test-code/nodejs", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Find out which runtime combinations really passed

The team supports two Node.js releases on two operating systems. A green Linux run establishes one combination. It leaves Windows paths and the second runtime untested. Copying an entire job four times invites accidental differences. A matrix defines the dimensions of variation while keeping the actual test command in one place.

A matrix expands a job definition into combinations. With two operating systems and two runtime versions the Cartesian product has four entries. An exclusion removes a matching combination. An inclusion can extend or add cases. This exercise keeps the full product and checks its membership independently so an accidental exclusion cannot silently narrow support.

## Balance evidence against elapsed time

Set fail-fast to false during compatibility investigation. One broken combination should leave results for the others. A max-parallel value of two limits simultaneous entries in this matrix. It does not reserve runners or make a separate job wait. A runtime version is an input to setup-node. Check the executable version inside the test as well, because a runner can have an unrelated default Node on PATH.

The picture follows one portable path test into four environments. Its path operation uses the platform's separator through the Node path library. Identical normalized file names should emerge even though their full native strings differ.

```dot
"One path test" -> "Ubuntu"
"One path test" -> "Windows"
"Ubuntu" -> "Linux 24" [label="24.14.0"]
"Ubuntu" -> "Linux 26" [label="26.7.0"]
"Windows" -> "Win 24" [label="24.14.0"]
"Windows" -> "Win 26" [label="26.7.0"]
```

## Worked example

Assume each case takes 90 seconds. Four serial cases would take 360 seconds. Two concurrent slots allow two waves of 90 seconds, or 180 seconds before queue and setup costs. If the Windows 24 case takes longer than its partner, the actual completion time depends on scheduling. The total compute work remains the sum of all executed cases.

For the local exercise use Node.js 26.7.0. The check validates the four requested pairs, executes one local case and deliberately feeds that runtime an incorrect expected version. The remaining combinations require appropriate runners.

## Implementation

Use a fresh copy of `course/examples/devops-matrix` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Use the exact Node.js 26.7.0 release for the host check. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
requested pairs 4
one local runtime verified, mismatch detected
```

## Reading the result

The host exercise intentionally fails when run under a different patch release. Diagnose the selected binary before changing the expectation. The negative control checks that a misconfigured runtime cannot print success just because the path calculation happens to work. Review each hosted matrix result separately. The script leaves no output files.

A wide matrix can become expensive when each job starts multiple services. Run inexpensive compatibility checks broadly and choose representative full-stack cases by actual support policy. If a required platform becomes unavailable, report a coverage gap and restore it explicitly.

## Interview questions

### Why quote version strings?

Runtime versions are identifiers. Quoting avoids YAML scalar interpretation and preserves exact formatting. A floating major selects a moving target instead.

### Does disabling fail-fast make a failing case acceptable?

It allows other cases to finish. It does not forgive the original failure. Optional experimental jobs require a separate policy.

### How would you decide whether to add a third platform?

Weigh the supported user base, platform-specific dependencies and past incidents against runner cost. Add a focused smoke test first and expand coverage when the evidence warrants it.

## Revision

Enumerate the supported product. Verify actual runtime identity. Distinguish concurrency from total work. Report the combinations executed.
