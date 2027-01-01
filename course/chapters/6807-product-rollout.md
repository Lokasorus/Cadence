{"id": "product-rollout", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "Launch readiness and staged rollout", "level": "Intermediate", "tags": ["Rehearse disabling a suggestion on a disconnected device", "Delivery and product decisions"], "prerequisites": "Experiment gates, local fallbacks and release ownership", "related": ["product-experiment", "product-stories", "product-roadmap"], "sources": {"Google SRE - Canary Release: Deployment Safety and Efficiency": "https://sre.google/workbook/canarying-releases/", "Google SRE: Role of Release Engineer and Best Practices": "https://sre.google/sre-book/release-engineering/", "Evaluation Context | OpenFeature": "https://openfeature.dev/docs/reference/concepts/evaluation-context/", "Data and file storage overview  |  App data and files  |  Android Developers": "https://developer.android.com/training/data-storage"}, "date": "2027-01-01", "project": true}

## Rehearse disabling a suggestion on a disconnected device

A learner opens a chapter on a train. The team has disabled an experimental suggestion after a wrong jump, but the device cannot receive a new setting. If yesterday's enablement lasts indefinitely, pressing a remote switch cannot restore ordinary reading for this learner.

A staged rollout limits who can encounter a change while the owner checks each stage. A canary is a small exposed group compared with an appropriate reference. Here the candidate is a local suggestion in a hypothetical research build. The signed study configuration would grant temporary permission to show the cue. The default is ordinary reading. No real release, study or remote configuration is created.

## Release checklist and authority

**Stage zero, internal only.** The reader engineer rehearses an interrupted update, duplicate keys, version changes, account switches and offline expiry. QA checks that outlines, saved notes and completion still work after disabling and restarting. Accessibility reviewers test focus order, spoken labels and dismissal. Record the exact candidate version, test evidence and responsible person. A failed check keeps the candidate internal.

**Stage one, controlled evaluation.** The research lead confirms consent and allocation records. Only after readiness sign-off, run the fixed four-week experiment on enrolled learners. Stop for privacy incidents or damaged journals and suspend enrollment on unexplained wrong jumps. During investigation keep ordinary reading available. The study cannot authorize expansion on incomplete evidence.

**Stage two, conditional canary.** A passing experiment permits a review. The product owner and release engineer must approve a separate monitored cohort of at most one percent of consenting eligible learners for 48 hours. Keep assignment stable. Compare fallback and wrong destinations with contemporaneous ordinary readers. Sparse data, new incidents or missing reports block any larger cohort. Every increase requires another review.

The diagram separates a release decision from local permission. Both must hold. An expired configuration can only remove the extra control.

```dot
"Candidate" -> "Internal checks" [label="rehearse"]
"Internal checks" -> "Study" [label="approved"]
"Study" -> "Ordinary reader" [label="hold or stop"]
"Study" -> "Canary review" [label="both bounds"]
"Canary review" -> "Local permission" [label="signed off"]
"Local permission" -> "Ordinary reader" [label="expired"]
```

## Worked example

Suppose a device receives a ten-minute permission at minute 100. A stop is ordered at minute 104. Online devices can disable immediately upon receipt. A disconnected device may retain permission for another six minutes. At minute 110 the exclusive expiry boundary disables it. Restart or an untrusted clock invalidates the permission in this design. Local profile and revision checks still apply at the moment of use.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-rollout` and add `release.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
study ordinary reader
99 False
104 True
109 True
110 False
```

## Reading the result

The actual fictional result leaves the ordinary reader in place. The passing string is a separate rehearsal input. The policy assumes a verified cohort decision and elapsed minutes on the same trusted monotonic clock. It does not implement transport or signing. The ten-minute choice trades shorter stale exposure against more frequent renewal and fewer offline suggestions.

For rollback, stop issuing permissions, disable reachable clients, confirm expiry on disconnected test devices and reopen saved chapters. Compare a journal snapshot before and after recovery. A flag cannot undo lost writes. Any evidence of corruption requires incident handling and a tested recovery procedure.

## Interview questions

### Why have an internal stage if the study has a control?

Randomization estimates impact. It cannot protect a journal from a destructive migration. Test invariants before exposure.

### Does one percent guarantee a small incident?

Only the exposed population is limited. One serious privacy failure is sufficient to stop, regardless of cohort size.

### What if even six minutes of exposure is unacceptable?

Require fresh authorization for the optional action or remove it from the offline design. Preserve the ordinary reader and account for the reduced reach in the evaluation.

## Revision

Set ownership, cohort, observation period and stop criteria. Test default behavior, permission expiry and restoration before asking for more exposure.
