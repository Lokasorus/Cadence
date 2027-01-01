{"id": "product-stories", "p": "product", "g": "Product management", "module": "Delivery and product decisions", "title": "User stories and acceptance criteria", "level": "Intermediate", "tags": ["Turn a promise about returning into observable tests", "Delivery and product decisions"], "prerequisites": "User needs and PRD boundaries", "related": ["product-requirements", "product-scope"], "sources": {"Writing user stories - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/agile-delivery/writing-user-stories", "User Stories With Examples and a Template | Atlassian": "https://www.atlassian.com/agile/project-management/user-stories", "Using moderated usability testing - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing"}, "date": "2027-01-01", "project": true}

## Turn a promise about returning into observable tests

A ticket reads “Resume should work correctly.” The engineer thinks this means opening the last chapter. The designer expects a choice of sections. The reviewer expects a saved note to survive dismissal. The ticket has compressed three independent questions into a statement that no one can verify consistently.

A user story connects a person, a desired action and the benefit. Acceptance criteria describe the conditions under which that story is complete. Use Given for the initial state, When for one action and Then for the observable outcome. A test should fail for a specific reason when the experience breaks.

## Three stories for the prototype

**Continuation.** As a learner returning after an interruption, I want to recognize a previously studied section so I can continue without scanning the whole chapter. Given a matching profile and a unique saved key in a partially read eight-section lesson, when I return after 24 hours and choose Continue, then the reader shows the matching section and announces its heading once.

**Deliberate review.** As a learner preparing for an interview, I want access to the outline even when a suggestion exists so I can locate an earlier definition. Given a valid suggestion, when I choose Outline, then focus moves to the normal outline without changing completion. Dismiss must leave me on the ordinary reader with my saved note intact.

**Recovery.** As a learner opening revised material, I want a predictable fallback so an obsolete location cannot send me to unrelated content. Given a missing, duplicate or outdated section reference, when I reopen the lesson, then the suggestion is absent and ordinary navigation remains usable.

The diagram shows a shared starting state with three different outcomes. Avoid testing each action from the previous action's mutated state. Reset the fixture before every scenario.

```dot
"Valid return" -> "Chosen heading" [label="continue"]
"Valid return" -> "Outline focus" [label="outline"]
"Valid return" -> "Ordinary reader" [label="dismiss"]
"Invalid reference" -> "Ordinary reader" [label="fallback"]
```

## Worked example

The proposed window includes hours 24 and 720. Check a value on either side of each endpoint. The same otherwise valid location at hour 23 must not offer a suggestion. At hour 24 it can. At 720 it still can, and at 721 it expires.

A defect using a strict greater-than comparison at the lower bound would fail exactly the 24-hour case. A test that uses only a convenient 48-hour break cannot detect that defect. Test a smaller chapter and completed state independently so each result has one explanation.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/product-stories` and add `suggestion.py` from `course/examples/_shared`. Use only the supplied synthetic case. No external packages or accounts are required. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
23 None
24 duplicates
720 duplicates
721 None
action cases 4
```

## Reading the result

The policy model exercises eligibility and routing. It cannot verify actual keyboard focus, spoken announcements or persistence across restarts. Keep those as explicit manual acceptance checks. Prepare a disposable journal with a known note, perform each action, close and reopen the reader, then compare the note and completion state with their saved baseline.

If a story has to wait for device testing, mark the unverified criterion and its owner. A collection of passing Python assertions does not establish the complete interface behavior.

## Interview questions

### Why include the user's benefit in a story?

It lets engineering evaluate simpler solutions. If the goal is recognizing a heading, a section cue may be sufficient without precise paragraph restoration.

### How do you handle a vague requirement such as fast navigation?

Define the start, end, target percentile, device class and test fixture. Record a baseline before choosing the allowed delay.

### Which acceptance test catches a stale location after a content update?

Show a valid offer, change the revision before selection and verify that Continue falls back without modifying the journal. An initial validation test alone misses that race.

## Revision

Describe one goal per story. Name the starting state, action and observable result. Test both sides of thresholds and separate policy evidence from device evidence.
