{"id": "ai-responsible", "p": "ai", "g": "Generative AI", "title": "Responsible AI", "level": "Intermediate", "tags": ["Evaluate who benefits, where the system fails and who can correct it", "Production"], "prerequisites": "Evaluation slices, uncertainty and risk controls", "related": ["ai-privacy", "ai-evaluation", "ai-guardrails"], "sources": {"NIST · Risk management framework": "https://www.nist.gov/itl/ai-risk-management-framework", "NIST · Generative artificial intelligence profile": "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence", "OpenAI API · Evaluation best practices": "https://platform.openai.com/docs/guides/evaluation-best-practices", "Statsmodels · Proportion confidence intervals": "https://www.statsmodels.org/stable/generated/statsmodels.stats.proportion.proportion_confint.html"}, "date": "2027-01-01", "module": "Production"}

## Evaluate who benefits, where the system fails and who can correct it

An explanation assistant passes 94 percent of reviewed English examples and 70 percent of mixed-language examples. If the test suite contains mostly English, the aggregate can look strong while a group of learners receives noticeably worse support. A responsible release decision needs to consider which users and tasks are represented, the severity of errors and how an affected person can obtain a correction.

## Connect risk to the intended use

Define what the assistant is intended to do and what decisions remain with people. Suggesting practice questions and assigning a student a permanent performance label have very different consequences. A system intended for study support should not silently become an authority for grading or eligibility decisions. Write down who reviews disputed content, how a learner can report an error and how corrections reach saved material.

Identify likely failures with domain reviewers and users. Examples include mistranslated instructions, inaccessible explanations, unsupported claims about course rules and unnecessary refusals on informal wording. Evaluate examples that reflect these risks. Availability of a metric is not itself a reason to optimize it.

## Report the denominator

For each slice, report successes, total cases and the evaluation method. An overall micro average pools all outcomes. A macro average gives equal weight to each defined slice. Neither choice automatically represents the application's actual traffic or the distribution of harms. Small samples have high uncertainty and can expose sensitive information. Choose collection and reporting practices carefully.

```dot
"Intended study use" -> "Define failure types"
"Define failure types" -> "Test language slices"
"Test language slices" -> "Quality and coverage"
"Quality and coverage" -> "Review weak evidence"
"Review weak evidence" -> "Revise and retest"
```

## Worked example

Use synthetic counts from three language styles. The first has 94 passes out of 100. The second has 14 out of 20. The third has four out of four. Give reviewers a warning when a group has fewer than ten observations, and flag observed accuracy below 80 percent for investigation. Compute a Wilson interval to show how little four perfect examples establish.

## Implementation

Save as `ai-responsible.py` and run `python ai-responsible.py` with Python 3.11 or newer.

```python
from math import sqrt

def wilson(hits, n, z=1.96):
    if not 0 <= hits <= n or n == 0:
        raise ValueError("invalid counts")
    p = hits/n
    denom = 1 + z*z/n
    middle = (p + z*z/(2*n))/denom
    radius = z*sqrt(p*(1-p)/n + z*z/(4*n*n))/denom
    return max(0., middle-radius), min(1., middle+radius)

groups = {"formal": (94, 100), "mixed": (14, 20), "shorthand": (4, 4)}
flags = []
for group, (hits, n) in groups.items():
    lo, hi = wilson(hits, n)
    print(group, hits, n, round(lo, 3), round(hi, 3))
    if n < 10 or hits/n < .8:
        flags.append(group)
micro = sum(a for a,b in groups.values()) / sum(b for a,b in groups.values())
macro = sum(a/b for a,b in groups.values()) / len(groups)
print(round(micro, 3), round(macro, 3), flags)
assert flags == ["mixed", "shorthand"]
assert wilson(4, 4)[0] < .6 and micro > .9
```

```text
formal 94 100 0.875 0.972
mixed 14 20 0.481 0.855
shorthand 4 4 0.51 1.0
0.903 0.88 ['mixed', 'shorthand']
```

## Reading the result

The pooled success rate exceeds 90 percent. Mixed-language performance deserves review, and four shorthand examples are insufficient to establish reliable performance. The approximate interval assumes independent binary observations. Several paraphrases from one document violate that assumption and can make a sample look more informative than it is. Use group-aware sampling for related cases.

The sample thresholds illustrate a review rule. They are not universal fairness criteria or legal requirements. Similar aggregate accuracy can still hide different error severity. Review the underlying examples, confirm labels with people familiar with each language style and check whether a change improves one group by harming another.

## Make remediation concrete

Record the model, prompt and corpus revision involved in a reported error. Provide a visible way to correct a mistaken answer and avoid using the same unsupported text in downstream tasks. Track time to review and recurrence. If risks remain unacceptable, narrow the supported use or route the affected task to human assistance.

## Interview questions

### Why report both micro and macro averages?

One reflects the observed sample mix and the other treats each chosen group equally. Their difference exposes sensitivity to group size. Neither substitutes for individual results and error severity.

### Can a perfect small sample justify a broad rollout?

A few observations leave considerable uncertainty and may cover only easy cases. Add representative tests and review failures before claiming reliable behavior.

### What makes human review meaningful?

Reviewers need relevant expertise, the evidence behind the output, enough time and authority to change or reject it. Track disagreement and whether corrections actually reach users.

## Revision

State the intended use and affected audience, report uncertainty by slice and assign an owner for correction. A release decision should include severity and remediation as well as averages.
