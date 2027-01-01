{"id": "product-scope", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "MVP boundaries and explicit non-goals", "level": "Intermediate", "tags": ["Choose the smallest test that preserves a learner's control", "Product discovery and prioritization"], "prerequisites": "Choosing a product hypothesis and validating stored state", "related": ["product-rice", "product-alternatives"], "sources": {"What is a Minimum Viable Product (MVP)? | Agile Alliance": "https://www.agilealliance.org/glossary/mvp/", "How the alpha phase works - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/agile-delivery/how-the-alpha-phase-works", "Data and file storage overview  |  App data and files  |  Android Developers": "https://developer.android.com/training/data-storage", "Privacy Principles": "https://www.w3.org/TR/privacy-principles/"}, "date": "2027-01-01", "project": true}

## Choose the smallest test that preserves a learner's control

The team has a prototype budget. One engineer proposes cloud synchronization, another proposes a recommendation engine and a third suggests saving the last paragraph on every scroll. All three create engineering work before the team knows whether a recognizable section cue improves the return experience. A minimum viable product should test the important uncertainty with a usable, bounded experience.

The proposed experiment asks whether seeing the name of a previously studied section helps someone resume. Start with a local prototype using fabricated locations. It can test recognition, dismissal and recovery without a backend. An always-correct mockup would be misleading because staleness after a chapter change is one of the central risks.

## Draw the boundary

Include a single optional suggestion inside an opened, partially read chapter of at least eight sections. Require a same-device location from a break of 24 through 720 hours, a matching chapter and revision and one unambiguous section key. The learner can choose Continue, Outline or Dismiss. Ordinary navigation must work if the suggestion is unavailable. Preserve notes and completion independently of the suggestion.

Exclude cross-device restoration, push notifications, generated summaries, personalized predictions and automatic jumps. A manual bookmark manager is also outside the first comparison. These choices reduce storage, identity and synchronization dependencies. They do not excuse broken accessibility or loss of user data.

The diagram runs every candidate through validity checks before offering a destination. A missing or repeated key never qualifies. A technically valid location still requires an explicit decision.

```dot
"Saved section" -> "Validate" [label="time and identity"]
"Validate" -> "Ordinary reader" [label="stale"]
"Validate" -> "Offer title" [label="unique match"]
"Offer title" -> "Section" [label="continue"]
"Offer title" -> "Ordinary reader" [label="dismiss"]
```

## Worked example

Use the Orders lesson at revision two with eight sections. The saved key is duplicates and the learner returns after 48 hours. The cue can appear. Continue resolves the matching section. Dismiss leaves the ordinary reader available. The original journal entry keeps the same saved note and completion flag.

Now revise the chapter to version three without changing the displayed heading. The prototype suppresses the suggestion. This conservative policy sacrifices some valid returns to avoid silently navigating to content whose meaning may have changed. A reviewed migration map could be tested later.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-scope` and add `suggestion.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
continue ('section', 'duplicates')
outline ('outline', None)
dismiss ('ordinary', None)
23 None
24 duplicates
720 duplicates
721 None
```

## Reading the result

The function models the policy with immutable input values. A real adapter must also confirm the correct local profile, reject malformed records, validate the destination again on selection and support manual recovery. The lab has no device storage, network or user tracking. Its tests establish the policy under stated inputs.

If the prototype fails to improve the intended task, retain the ordinary outline and investigate heading clarity. A fast implementation can be discarded when it resolves the learning question without meeting the outcome.

## Interview questions

### Why include stale references in the first prototype?

A wrong destination is a core risk. Testing only perfect saved locations would exaggerate value and hide the need for a fallback.

### Why defer synchronization?

It adds cross-device identity, conflict and privacy decisions. The first hypothesis concerns same-device recognition and can be examined without those costs.

### When should the scope expand?

Require evidence that the bounded cue helps, that failure handling preserves learner control and that a remaining unmet job requires the extra feature. Estimate that next investment separately.

## Revision

Identify the riskiest assumption. Include realistic fallback paths. Write explicit non-goals and keep data integrity and accessibility inside the boundary.
