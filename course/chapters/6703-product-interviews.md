{"id": "product-interviews", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "Interview guides and unbiased discovery", "level": "Beginner", "tags": ["Ask about the last interrupted study session", "Product discovery and prioritization"], "prerequisites": "The difference between a task and a proposed feature", "related": ["product-jobs", "analysis-sampling"], "sources": {"Using in-depth interviews - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/using-in-depth-interviews", "Getting informed consent for user research - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/getting-users-consent-for-research", "Learning about users and their needs - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/start-by-learning-user-needs", "Privacy Principles": "https://www.w3.org/TR/privacy-principles/"}, "date": "2027-01-01"}

## Ask about the last interrupted study session

An engineer asks whether a smart resume button would make learning easier. The participant agrees. The team now has a friendly reaction to an attractive description, yet it still does not know what happened during the last interruption. A discovery interview should uncover behavior, circumstances and consequences before asking someone to evaluate a specific solution.

Recruit a mix of people who recently returned to a long lesson, including those who resumed easily, switched to review or stopped trying. Include different font settings and input methods. Inviting only frequent shortcut users would leave out people who never found a workable strategy. The following is a proposed script for a fictional study. No interviews are being conducted.

## Twenty-minute moderator guide

**Minutes 0–2.** “We are exploring how people return to study material. This is voluntary. You can skip a question or stop at any time. We will use a sample lesson and write brief anonymous observations. Please keep personal notes and accounts closed. May we continue and take those notes?” Explain who will see the notes and when they will be deleted before seeking agreement. Stop if consent is missing.

**Minutes 2–7.** “Tell me about the last time you came back to a lesson after a break. What were you trying to do? What happened immediately after you opened it?” Ask how they recognized the right place. Wait for their vocabulary before offering examples.

**Minutes 7–13.** “Using this sample chapter, show me how you would return to the example we marked earlier. Tell me when you have found it.” Observe the route, time to the intended section and any reversal. Leave the outline and existing navigation available. Avoid coaching.

**Minutes 13–18.** “What made that easy or difficult? Tell me about a time when you wanted a different section. What did you do then?” Ask what changed after resizing text or after content updates only after the unprompted account.

**Minutes 18–20.** Summarize the steps in the participant's words. Ask “What have I misunderstood or missed?” Confirm how they can withdraw their information and close the session.

The diagram places consent before any observation. The closing check returns the interpretation to the participant for correction.

```dot
"Explain study" -> "Stop" [label="declines"]
"Explain study" -> "Recent example" [label="consents"]
"Recent example" -> "Sample task" [label="observe"]
"Sample task" -> "Check summary" [label="correct notes"]
```

## Worked example

Suppose the participant describes scrolling, then opens the outline during the task. Record both observations and the context in which each occurred. A weak note says the person needs bookmarks. A stronger note records that the participant scanned headings for 45 seconds and used a remembered example title to recognize the destination.

A second participant declines note taking. Under this proposed protocol the session ends. A scheduling count may show an unused slot without preserving research answers. The run sheet below checks that refusal does not generate a task record.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Block:
    name: str
    minutes: int

plan = [Block("consent",2),Block("recent episode",5),Block("sample task",6),
        Block("alternatives",5),Block("summary",2)]
def run(agreed,withdraw_before=None):
    if not agreed:
        return []
    elapsed,log = 0,[]
    for block in plan:
        if block.name==withdraw_before:
            return []
        log.append((block.name,elapsed,elapsed+block.minutes))
        elapsed += block.minutes
    return log
print(run(True))
print("declined",run(False))
assert run(True)[-1][-1]==20
assert run(False)==run(True,"alternatives")==[]
assert all(a[2]==b[1] for a,b in zip(run(True),run(True)[1:]))
```

```text
[('consent', 0, 2), ('recent episode', 2, 7), ('sample task', 7, 13), ('alternatives', 13, 18), ('summary', 18, 20)]
declined []
```

## Reading the result

No dependencies are needed. Delete the script after the rehearsal. The program models this guide's timing and discard-on-withdrawal policy. It cannot determine whether someone understood the study or whether an interviewer introduced bias. Rehearse with a colleague who deliberately gives short, contradictory answers. Practice asking for clarification without naming the preferred feature.

Use a synthetic task document and avoid copying lesson text, journals or screen recordings into research notes. A more invasive study would need its own approved collection, consent and retention arrangements.

## Interview questions

### Why ask about a recent episode?

A concrete sequence exposes triggers, workarounds and costs. If the participant cannot recall one, label that gap and move to a clearly identified sample task.

### What if the participant immediately requests a button?

Record the request and ask what they were doing when they wanted it. The underlying need may be recognizing a heading or recovering from a mistaken jump.

### How would you investigate people who abandon the flow?

Recruit through a route independent of successful return, offer accessible participation options and compare nonresponse by recruitment source. Avoid treating silence as evidence of satisfaction.

## Revision

Ask permission first. Reconstruct behavior before suggesting solutions. Observe a controlled task, check the interpretation and minimize retained information.
