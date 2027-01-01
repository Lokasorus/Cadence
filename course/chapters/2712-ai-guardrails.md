{"id": "ai-guardrails", "p": "ai", "g": "Generative AI", "title": "Guardrails", "level": "Intermediate", "tags": ["Enforce boundaries before retrieval, generation and delivery", "Production"], "prerequisites": "Input validation, scoped retrieval and model error handling", "related": ["prompt-defense", "ai-records", "rag-citations"], "sources": {"Amazon Bedrock · Guardrails": "https://docs.aws.amazon.com/bedrock/latest/userguide/guardrails.html", "OpenAI API · Safety for agent workflows": "https://platform.openai.com/docs/guides/agent-builder-safety", "NIST · Generative artificial intelligence profile": "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence"}, "date": "2027-01-01", "module": "Production"}

## Enforce boundaries before retrieval, generation and delivery

A tutoring assistant can explain a course policy using approved passages. A correct-looking answer can still be inappropriate for delivery if its source belongs to another class, if it presents an unsupported deadline or if it asks the application to perform an unapproved action. Guardrails are checks that constrain what information and operations are permitted at each stage.

## Put checks where the decision is made

Before retrieval, derive access scope from authenticated state. Before a tool call, validate its operation, inputs and required approvals. Before generation, provide only eligible evidence and limit output size. Before delivery, verify the output contract and cited support. A final text classifier cannot undo data already sent to a provider or a side effect already committed.

Distinguish hard policy rules from probabilistic detectors. A course membership check can be deterministic. An ambiguous question or uncertain content classification may require review. Decide what happens when a detector times out. For an operation requiring evidence, missing evidence must not count as success. Where a safe alternative exists, such as general study guidance, return it under a separate clearly labeled path.

## Make outcomes testable

Assign stable statuses for unsupported requests, missing source material, invalid output and review. Present a concise explanation to the user while keeping detailed diagnostics limited to authorized operators. A refusal should not reveal which inaccessible records exist. Keep guardrail behavior consistent through retries, alternative providers and response caches.

```dot
"Course request" -> "Scope check"
"Scope check" -> "Eligible passage"
"Eligible passage" -> "Typed proposal"
"Typed proposal" -> "Evidence check"
"Evidence check" -> "Display"
"Evidence check" -> "Review"
```

## Worked example

Build a read-only policy assistant for one course. The application supplies the currently allowed records. A model proposal can return a reference and a proposed deadline. The host checks the exact field set, reference membership, current policy state and deadline. A timeout in the evidence checker routes the proposal to review.

## Implementation

Save as `ai-guardrails.py` and run `python ai-guardrails.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Notice:
    course: str
    deadline: str
    active: bool

catalog = {"N1": Notice("OS", "Friday", True),
           "N2": Notice("DB", "Monday", True),
           "N3": Notice("OS", "Tuesday", False)}

def deliver(scope, draft, checker_ready=True):
    eligible = {key: r for key, r in catalog.items()
                if r.course in scope and r.active}
    if type(draft) is not dict or set(draft) != {"ref", "day"}:
        return "invalid"
    ref = draft["ref"]
    if type(ref) is not str or ref not in eligible:
        return "unavailable"
    if not checker_ready:
        return "review"
    record = eligible[ref]
    if draft["day"] != record.deadline:
        return "unsupported"
    return f"Due {record.deadline} [{ref}]"

scope = {"OS"}
proposal = {"ref": "N1", "day": "Friday"}
checks = [proposal, dict(proposal, day="Sunday"), dict(proposal, ref="N2"),
          dict(proposal, ref="N3"), dict(proposal, save=True)]
results = [deliver(scope, d) for d in checks]
print(results)
print(deliver(scope, proposal, False))
assert results == ["Due Friday [N1]", "unsupported", "unavailable",
                   "unavailable", "invalid"]
assert deliver(set(), proposal) == deliver(scope, dict(proposal, ref="missing"))
```

```text
['Due Friday [N1]', 'unsupported', 'unavailable', 'unavailable', 'invalid']
review
```

## Reading the result

The answer shown to the user is constructed from the approved record. A proposed date that differs from the source is withheld. An expired record and an inaccessible one have the same outward result. An unexpected action field is rejected, and the program contains no write operation. The fixture implements a narrow exact policy. It does not detect every possible harmful or misleading free-text response.

## Test both overblocking and missed problems

Use reviewed allowed examples, denied cases, ambiguous cases and simulated dependency failures. Count inappropriate deliveries and unnecessary rejections separately. Check the complete user-visible path including streamed content. Displaying provisional text before a required check can defeat a later decision to withhold it. Buffer content that must pass review before release.

Re-evaluate after changing prompts, models or retrieval policies. A sharp increase in review rate may signal a changed output format or a broken checker, not a change in user behavior.

## Interview questions

### Why keep a policy check outside the prompt?

Application state and permissions can change during a session. The host controls actual reads and writes and can verify the current rule at the point of use.

### Can a good evaluation score replace runtime checks?

An evaluation observes a sample of conditions. Runtime checks enforce exact constraints on each request, including changes in authorization and data freshness.

### What if the checking service is unavailable?

Follow the declared consequence policy. Here source-dependent answers require review. An unrelated low-risk route could continue only if it satisfies its own requirements.

## Revision

Enforce scope before access, verify evidence before display and separate hard constraints from uncertain judgments. Test failures and valid requests together.
