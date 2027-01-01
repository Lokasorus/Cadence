{"id": "llm-reasoning", "p": "ai", "g": "Generative AI", "title": "Reasoning models", "level": "Advanced", "tags": ["Spend extra computation on candidates that can be checked", "LLMs"], "prerequisites": "Conditional generation, sampling and model evaluation", "related": ["llm-sampling", "llm-rlhf", "llm-hallucinations"], "sources": {"DeepSeek-AI · DeepSeek-R1": "https://arxiv.org/abs/2501.12948", "Cobbe et al. · Training verifiers to solve math word problems": "https://arxiv.org/abs/2110.14168", "Snell et al. · Scaling LLM test-time compute": "https://arxiv.org/abs/2408.03314"}, "date": "2027-01-01", "module": "LLMs"}

## Spend extra computation on candidates that can be checked

A planner must allocate a short study session. A fluent suggestion may violate a prerequisite, overlap two tasks or exceed the time available. A reasoning-oriented language model is trained or configured to spend effort on multi-step problems. Its response still needs an acceptance criterion. In a planning task a valid schedule provides stronger evidence than a confident explanation.

## Training and inference offer different controls

Training can reward outcomes that pass a verifier, use curated demonstrations or transfer behavior from a stronger model. These approaches change the policy that proposes solutions. At inference, an application can spend additional computation on a longer attempt, alternative candidates or feedback-based correction. These choices change latency and resource use even with a fixed policy.

A verifier can be a deterministic test, a learned model or a human review. A deterministic test is particularly useful when requirements are explicit. A learned verifier can compare open-ended responses but needs independent evaluation. In either case distinguish finding a correct candidate from selecting one.

```math
P(\text{at least one success})=1-(1-p)^k
```

This expression assumes k independent attempts with the same success probability p. With p equal to one quarter and four attempts, it is about 0.684. Near-identical generations can violate independence. Even if one candidate is valid, a weak selector can pick the wrong one.

```dot
"Problem and budget" -> "Proposed schedules"
"Proposed schedules" -> "Constraint verifier"
"Constraint verifier" -> "Reject invalid plans"
"Constraint verifier" -> "Rank valid plans"
"Rank valid plans" -> "Selected schedule"
```

## Worked example

Prepare notes for 15 minutes, solve for 25 and review for 10. Each step requires the previous one. The deadline is minute 60. A schedule lists each task with its starting minute. Compare a small fixed set of proposals so the verifier can be tested separately from model quality. Among feasible candidates minimize completion time.

## Implementation

Save as `llm-reasoning.py` and run `python llm-reasoning.py` with Python 3.11 or newer.

```python
duration = {"notes": 15, "solve": 25, "review": 10}
requires = {"solve": "notes", "review": "solve"}
proposals = [
    [("notes", 0), ("solve", 10), ("review", 35)],
    [("notes", 0), ("review", 15), ("solve", 25)],
    [("notes", 5), ("solve", 20), ("review", 45)],
    [("notes", 0), ("solve", 15), ("review", 40)]]

def verify(plan):
    if len(plan) != len(duration) or set(dict(plan)) != set(duration):
        return None
    end, done = 0, set()
    for name, start in plan:
        if type(start) is not int or start < end:
            return None
        if name in requires and requires[name] not in done:
            return None
        end = start + duration[name]
        done.add(name)
    return end if end <= 60 else None

def select(limit):
    feasible = []
    for i, plan in enumerate(proposals[:limit]):
        score = verify(plan)
        if score is not None:
            feasible.append((score, i))
    return min(feasible, default=None)

for k in (1, 2, 3, 4):
    print(k, select(k))
assert select(2) is None and select(4) == (50, 3)
assert verify([("notes", 0)] * 3) is None
assert verify([("notes", 11), ("solve", 26), ("review", 51)]) is None
```

```text
1 None
2 None
3 (55, 2)
4 (50, 3)
```

## Reading the result

The first candidate overlaps. The second schedules review before solving. The third is valid but starts five minutes late. The fourth reaches the lower bound given by the sum of task durations. Once a feasible plan meets that bound, further search cannot improve the objective under these assumptions.

The verifier assumes already parsed task-time pairs in execution order. It runs in linear time per plan with average constant-time set operations. A real interface also needs structural validation and bounded inputs. If no candidate passes, report the failure or use a deterministic scheduling algorithm. For this simple fixed chain, direct scheduling is cheaper than generating alternatives.

## Compare reasoning budgets fairly

Log first-attempt accuracy, fraction with any valid candidate, selected-answer accuracy, latency and cost at several budgets. Keep prompts and acceptance tests fixed. Review cases where a checker accepts the wrong behavior because it omitted a constraint. Return a concise justification or verifiable result with the chosen answer.

## Interview questions

### When does voting fail?

Several candidates can repeat the same systematic mistake. A minority solution may be the only one that satisfies a hard constraint. Verify eligibility before comparing popularity.

### How does a reward differ from a verifier?

A verifier evaluates an output. Its result can become a training reward or an inference-time acceptance rule. The same test can be used in either role, with independent tests reserved for evaluation.

### Why cap the search?

Some prompts remain ambiguous or infeasible regardless of the number of samples. Bound attempts and time, recognize a proven optimum and escalate unresolved cases explicitly.

## Revision

Specify the correctness test, candidate budget, selection objective and stop condition. Measure finding a solution separately from choosing one.
