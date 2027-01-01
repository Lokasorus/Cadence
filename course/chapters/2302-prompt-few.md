{"id": "prompt-few", "p": "ai", "g": "Generative AI", "title": "Few shot", "level": "Intermediate", "tags": ["Choose demonstrations that clarify a decision boundary", "Prompting"], "prerequisites": "Zero-shot classification, dataset splits and context budgets", "related": ["prompt-zero", "llm-window", "gen-nlp"], "sources": {"Brown et al. · Language Models are Few-Shot Learners": "https://arxiv.org/abs/2005.14165", "Lu et al. · Fantastically ordered prompts and where to find them": "https://arxiv.org/abs/2104.08786", "OpenAI API · Prompt engineering": "https://platform.openai.com/docs/guides/prompt-engineering"}, "date": "2027-01-01", "module": "Prompting"}

## Choose demonstrations that clarify a decision boundary

A learner writes add a session on tries. A zero-shot classifier may associate the technical noun with study content even though the requested action is scheduling. A demonstration that pairs a study topic with a planning request can teach the intended distinction more economically than another paragraph of instructions.

Few-shot prompting supplies a small set of solved examples inside the current input. The examples illustrate task semantics, label spelling and response style. A model can condition on them without changing its stored parameters. They consume context on each request and their influence can vary with choice and order.

## Choose examples by information value

Start with development errors. Select a contrastive pair where the topic stays constant while the requested action changes. Include a mixed case if ambiguity is an allowed category. Avoid showing the same easy pattern repeatedly. If the user asks about graphs, examples mentioning graphs may be helpful, but three examples all labeled STUDY can bias the output.

For larger banks, retrieve examples by similarity, then apply constraints for class coverage, diversity and budget. Keep evaluation items and close paraphrases out of the example pool. If users provide examples, check that the current request is allowed to see them. Cross-user retrieval can expose private text.

```dot
"Reviewed example bank" -> "Score word overlap"
"Unsolved request" -> "Score word overlap"
"Score word overlap" -> "One per label"
"One per label" -> "Alternating turns"
"Alternating turns" -> "Final user request"
```

## Worked example

Use a reviewed bank of five examples. Select one from each label by Jaccard overlap, which divides the number of shared unique words by the size of the union. Break ties by earlier bank order. Construct a chat transcript with alternating user and assistant messages. The last user turn has no supplied answer.

## Implementation

Save as `prompt-few.py` and run `python prompt-few.py` with Python 3.11 or newer.

```python
from itertools import permutations

bank = [("explain graphs", "STUDY"),
        ("explain arrays", "STUDY"),
        ("schedule graphs", "PLAN"),
        ("move arrays to friday", "PLAN"),
        ("explain graphs and schedule review", "REVIEW")]
query = "schedule arrays to friday"

def words(s):
    return set(s.casefold().split())

def overlap(a, b):
    x, y = words(a), words(b)
    return len(x & y) / max(1, len(x | y))

def select(text):
    usable = [pair for pair in bank if words(pair[0]) != words(text)]
    return [max((pair for pair in usable if pair[1] == label),
                key=lambda pair: overlap(text, pair[0]))
            for label in ("STUDY", "PLAN", "REVIEW")]

def messages(text, examples):
    turns = [("system", "Label teaching STUDY, scheduling PLAN, mixed REVIEW.")]
    for example, label in examples:
        turns.extend([("user", example), ("assistant", label)])
    return turns + [("user", text)]

selected = select(query)
requests = [messages(query, order) for order in permutations(selected)]
print(selected)
print(len(requests), len(requests[0]), requests[0][-1])
assert selected[1][0] == "move arrays to friday"
assert all(turns[-1] == ("user", query) for turns in requests)
assert len({tuple(t) for t in requests}) == 6
```

```text
[('explain arrays', 'STUDY'), ('move arrays to friday', 'PLAN'), ('explain graphs and schedule review', 'REVIEW')]
6 8 ('user', 'schedule arrays to friday')
```

## Reading the result

The selected planning example shares arrays, to and friday with the request. Their union contains five distinct words, giving overlap 0.6. The planning example about graphs shares only schedule. Selecting one per label preserves a contrasting teaching case and a mixed case. The three demonstrations create six possible orderings, all ending in the same question.

The program produces requests for an order-sensitivity experiment. It does not predict labels. Run each ordering against a fixed model on a development set, compare the spread in accuracy and track flip rates for identical queries. Choose the ordering policy before evaluating on held-out data. Check the actual token cost rather than counting chat turns.

## Known limitations

The simple equality filter removes identical word sets but does not detect close paraphrases or common document origins. Split examples by source group upstream. The selector assumes every label has an eligible example. For sparse banks choose a documented fallback, such as using fewer examples or reverting to a zero-shot request.

## Interview questions

### Why alternate user and assistant roles?

The transcript demonstrates what a completed response should look like when the new user message arrives. Formatting should match the model's expected chat template.

### Can adding examples hurt?

Incorrect, redundant or irrelevant labels can shift the apparent decision boundary. Extra examples can also crowd out the actual question or evidence. Compare against the zero-shot baseline.

### Why test all six permutations here?

It isolates order while holding membership fixed. Large banks have factorially many orderings, so evaluate a reproducible sample of orders and report variation.

## Revision

Choose solved examples that distinguish confusable cases. Keep the last query unsolved, isolate the test set and measure ordering and context costs.
