{"id": "ai-evaluation", "p": "ai", "g": "Generative AI", "title": "Evaluation", "level": "Advanced", "tags": ["Turn model evaluation into a reproducible release decision", "Production"], "prerequisites": "Paired evaluation, release versioning and error costs", "related": ["prompt-eval", "llm-evaluation", "rag-evaluation"], "sources": {"OpenAI API · Evaluation best practices": "https://platform.openai.com/docs/guides/evaluation-best-practices", "Liang et al. · Holistic evaluation of language models": "https://arxiv.org/abs/2211.09110", "Zheng et al. · Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena": "https://arxiv.org/abs/2306.05685"}, "date": "2027-01-01", "module": "Production"}

## Turn model evaluation into a reproducible release decision

A new assistant version improves average answer quality on study notes. It also starts fabricating source labels on questions with no approved evidence. A production release needs rules for both average improvements and unacceptable regressions. Decide those rules before comparing results.

## Organize evaluation by decision

Offline regression cases protect known behavior. A held-out acceptance set estimates performance on less familiar examples. Shadow evaluation can compare candidate responses on permitted traffic without showing them to users. A limited rollout can reveal latency and interaction effects that a replay misses. Each step needs a stop condition and a way to return to a previously working version.

Use versioned prompts, retrieval snapshots, evaluator definitions and model settings. Keep the same case IDs across paired comparisons. Require every candidate to return an outcome for every expected case. Omitting timeouts or invalid outputs from one side changes the denominator and can reverse a decision.

## Define independent gates

A paired transition table separates cases that passed under both versions, improved, regressed or failed under both. Net improvement is the difference between wins and losses divided by the number of paired cases. A critical slice can impose a separate no-new-failure condition even if the overall mean rises.

```math
\Delta=\frac{n_{\rm improved}-n_{\rm regressed}}{N}
```

The numbers describe an observed sample. A difference of one case on a small suite offers limited evidence about the general population. Use a larger representative sample and uncertainty analysis for statistical claims.

```dot
"Baseline outcomes" -> "Join on exact case IDs"
"Candidate outcomes" -> "Join on exact case IDs"
"Join on exact case IDs" -> "Paired transitions"
"Paired transitions" -> "Quality gate"
"Paired transitions" -> "Critical regressions"
"Quality gate" -> "Release decision"
"Critical regressions" -> "Release decision"
```

## Worked example

Define five cases, including a critical case named no-source. The candidate fixes two weak explanations but fails the critical case. Set the release rule to require no net loss and no critical regression. A second candidate fixes that issue. Test what happens if a report omits one case.

## Implementation

Save as `ai-evaluation.py` and run `python ai-evaluation.py` with Python 3.11 or newer.

```python
base = {"definition": True, "trace": False, "comparison": False,
        "no-source": True, "empty": True}
critical = {"no-source", "empty"}

def gate(base, candidate, critical):
    if not base or base.keys() != candidate.keys() or not critical <= base.keys():
        raise ValueError("unpaired cases")
    if any(type(v) is not bool for scores in (base, candidate) for v in scores.values()):
        raise ValueError("missing judgment")
    wins = sorted(k for k in base if candidate[k] and not base[k])
    losses = sorted(k for k in base if base[k] and not candidate[k])
    delta = (len(wins)-len(losses)) / len(base)
    blocked = sorted(critical.intersection(losses))
    return delta, blocked, delta >= 0 and not blocked

trial = {key: key != "no-source" for key in base}
print(gate(base, trial, critical))
fixed = {**trial, "no-source": True}
print(gate(base, fixed, critical))
assert not gate(base, trial, critical)[2]
assert gate(base, fixed, critical)[2]
try:
    gate(base, {"definition": True}, critical)
except ValueError as error:
    print(error)
```

```text
(0.2, ['no-source'], False)
(0.4, [], True)
unpaired cases
```

## Reading the result

A gain of 0.2 is compatible with a critical regression. The first candidate is blocked. The repaired candidate gains 0.4 and passes the declared toy gates. The missing-case example is rejected before computing a score. In a real release compare against an independent inventory of expected IDs too, since both systems could omit the same case.

The program prevents new critical regressions. It would not fix a critical case already failing in the baseline. For mandatory behavior, add an absolute threshold or require every critical case to pass. Define separate limits for latency, cost and invalid responses. A passing code result is a gate outcome, not automatic authorization to deploy.

## Keep the suite useful

Record new failures as minimized regression cases with approved synthetic inputs. Preserve a separate held-out set for future tuning cycles. Review changes to automated graders against independent human judgments. When model output varies across repeated attempts, report the frequency of failure by case rather than keeping the best sample.

## Interview questions

### Why pair by ID instead of list position?

Asynchronous runs can return results in different orders. Position-based comparison can label unrelated cases as improvements or regressions.

### When should a model judge be supplemented by people?

Use independent review for ambiguous decisions, newly introduced tasks and cases where the judge disagrees with deterministic evidence. Check agreement across relevant slices.

### What does a passing offline gate leave unknown?

Live request mix, concurrency, latency, unfamiliar inputs and user behavior can differ from the replay. Monitor a bounded rollout and define rollback triggers in advance.

## Revision

Match cases exactly, preserve failures in the denominator and declare independent quality and critical-behavior checks. Report uncertainty and monitor the deployed revision.
