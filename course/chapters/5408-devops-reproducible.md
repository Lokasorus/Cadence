{"id": "devops-reproducible", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "Reproducible builds and artifact identity", "level": "Intermediate", "tags": ["Build identical bytes twice and detect a real change", "Continuous integration"], "prerequisites": "Git tags and JSON encoding", "related": ["devops-tags", "devops-artifacts"], "sources": {"SOURCE_DATE_EPOCH — reproducible-builds.org": "https://reproducible-builds.org/docs/source-date-epoch/", "Workflow syntax for GitHub Actions - GitHub Docs": "https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax", "GitHub - actions/setup-node: Set up your GitHub Actions workflow with a specif": "https://github.com/actions/setup-node", "GitHub - actions/checkout: Action for checking out a repo · GitHub": "https://github.com/actions/checkout", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Build identical bytes twice and detect a real change

Two jobs build a planner catalogue at the same commit. The page titles match, yet the release checksums differ. One builder walks the input files in another order and inserts its wall clock in the output. Comparing visible titles missed both sources of variation. A reproducible build produces the same bytes when given the same declared inputs under the stated build conditions.

Begin with the artifact boundary. Here it is one UTF-8 JSON file with an explicit schema number. Sort records by a stable unique ID, specify field order and write one line feed at the end. Use a supplied source timestamp instead of asking each builder for its current time. Keep the runner hostname, elapsed time and attempt number in separate operational logs. They describe the run, not the catalogue content.

## Decide what a checksum establishes

A digest is a compact identifier computed from file bytes. Compare two independently produced files before storing the approved digest. During promotion compare the bytes received with that trusted record. Matching a checksum supplied by the same untrusted source as the file offers little assurance about who built it. A release also needs a trusted producer and a record tying the artifact to the approved inputs.

The diagram converges from differently ordered input lists. An actual change to the title should still produce different bytes. That negative case prevents an accidentally constant build from looking reproducible.

```dot
"Grid then Flex" -> "Canonical records"
"Flex then Grid" -> "Canonical records"
"Canonical records" -> "UTF-8 file" [label="fixed epoch"]
"UTF-8 file" -> "Same digest"
"Edited title" -> "Different digest"
```

## Worked example

Use a source timestamp of 1704067200 seconds from the Unix epoch, corresponding to the start of January 2024 UTC. The fixture lists IDs two and one. The first build sorts them to one and two. Reverse the file order and run a second build into another directory. The files should match byte for byte. Rename Grid to Tables and confirm that the old release identity no longer matches.

In the hosted exercise the timestamp comes from the checked-out commit. Within one checkout, execute two independent processes and compare their outputs. This catches a narrow class of local variation. A stronger verification uses independently provisioned builders.

## Implementation

Use a fresh copy of `course/examples/devops-reproducible` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Install Node.js 26.7. Output files remain in the disposable directory. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
c907687a08125db998ed6f8596cd47326ef20efc29b567abe589d5f889600922
reordering stable, title edit detected
```

## Reading the result

The fixed epoch is an input, so two different commits with different timestamps can produce different output even when the titles match. Decide whether that metadata belongs inside the deliverable. The script rejects duplicate IDs because their relative order would otherwise depend on input order. It also rejects a missing timestamp instead of falling back to the wall clock.

For a full web build inspect archive timestamps, generated file ordering, dependency locks, toolchain versions and absolute paths in source maps. Compare intermediate products to find the first divergence before changing the release policy.

## Interview questions

### Why compare bytes as well as parsed JSON?

Reformatting can leave the same parsed values but change a delivered artifact. If semantic compatibility is the only requirement, document that weaker comparison explicitly.

### Does a stable digest prove the program is correct?

It identifies the same bytes. Functional tests and review still establish expected behavior. A reproducible bug remains a bug.

### How would you investigate differences between two CI workers?

Record the inputs, compare tool versions and locale, then compare intermediate files. If a timestamp differs, identify its source and move runtime metadata out of the artifact or derive it deterministically.

## Revision

Define the exact artifact. Stabilize ordering and time inputs. Compare repeated builds and a deliberate edit. Bind release evidence to trusted inputs.
