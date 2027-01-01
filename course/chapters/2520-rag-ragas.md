{"id": "rag-ragas", "p": "ai", "g": "Generative AI", "title": "RAGAS", "level": "Intermediate", "tags": ["Check Ragas retrieval metrics against a hand calculation", "RAG"], "prerequisites": "Evaluation datasets, precision, recall and Python async calls", "related": ["rag-evaluation", "rag-citations", "vec-semantic"], "sources": {"Es et al. · Ragas": "https://arxiv.org/abs/2309.15217", "Ragas · Available metrics": "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/", "Ragas · Context precision": "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_precision/", "Ragas · Context recall": "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/context_recall/", "Ragas · Faithfulness": "https://docs.ragas.io/en/stable/concepts/metrics/available_metrics/faithfulness/"}, "date": "2027-01-01", "module": "RAG"}

## Check Ragas retrieval metrics against a hand calculation

Ragas is an evaluation toolkit for language-model applications. A metric is useful only when its inputs and interpretation match the failure being investigated. A retrieval team with reviewed passage IDs can score overlap directly. A team checking whether a paragraph follows from evidence needs a claim-support assessment. These are different questions even if the toolkit can report both in one evaluation.

## Choose the metric and its required fields

A single-turn record can contain a user question, retrieved passages, a response, reference material and passage IDs. An ID-based metric needs retrieved and reference identities. It does not read the generated response. A faithfulness metric instead concerns whether claims in the response can be supported by the supplied context. Some Ragas metrics require a judge model or embeddings. The following exercise uses only ID sets and runs without a provider.

Let R be the set of retrieved IDs and G the set of relevant passage IDs. For nonempty sets, their overlap produces the following two quantities.

```math
P_{\rm ID}=\frac{|R\cap G|}{|R|},\qquad
R_{\rm ID}=\frac{|R\cap G|}{|G|}
```

These particular ID metrics are insensitive to order. Other context precision variants can reward relevant items appearing earlier. Preserve the exact metric class and library version in reports. A generic label such as precision is insufficient for comparing runs across implementations.

```dot
"Retrieved A, B, C" -> "Unique retrieved IDs"
"Reference A, D" -> "Unique gold IDs"
"Unique retrieved IDs" -> "Overlap A"
"Unique gold IDs" -> "Overlap A"
"Overlap A" -> "Precision one third"
"Overlap A" -> "Recall one half"
```

## Worked example

A search returns A, B and C while the reference requires A and D. One retrieved item is relevant, and one of two required IDs is found. Compute the numbers manually and compare with the Ragas 0.4.4 implementation. Repeat the test with reordered and duplicated hits, then with exactly the two required passages.

## Implementation

Install the example dependency in a virtual environment with `python -m pip install ragas==0.4.4`.

Save as `rag-ragas.py` and run `python rag-ragas.py` with Python 3.11 or newer.

```python
# dependency ragas==0.4.4
import os
os.environ["RAGAS_DO_NOT_TRACK"] = "true"
import asyncio
from math import isclose
from ragas import SingleTurnSample
from ragas.metrics import IDBasedContextPrecision, IDBasedContextRecall

async def evaluate(hits, gold):
    if not hits or not gold:
        return None
    sample = SingleTurnSample(retrieved_context_ids=hits, reference_context_ids=gold)
    p = await IDBasedContextPrecision().single_turn_ascore(sample)
    r = await IDBasedContextRecall().single_turn_ascore(sample)
    overlap = len(set(hits) & set(gold))
    assert isclose(p, overlap/len(set(hits)))
    assert isclose(r, overlap/len(set(gold)))
    return round(float(p), 3), round(float(r), 3)

async def main():
    gold = ["A", "D"]
    for hits in [["A", "B", "C"], ["C", "B", "A", "A"], ["D", "A"]]:
        print(await evaluate(hits, gold))
    assert await evaluate([], gold) is None

asyncio.run(main())
```

```text
(0.333, 0.5)
(0.333, 0.5)
(1.0, 1.0)
```

## Reading the result

The first two runs give the same values because duplicate IDs collapse into a set. Moving A to the bottom makes no difference. The final run achieves one on both measures. An empty input is routed to a separate reporting path here. In a full evaluation include empty retrieval as a miss on answerable questions and track empty references as a distinct subset.

The pinned version exposes these two ID metrics through a compatibility import that can emit deprecation warnings. The printed scores are standard output. Recheck the installed metric API before upgrading and keep the hand calculation as a regression test. Use stable string IDs that include document version and passage identity. A change in chunk boundaries can invalidate earlier reference IDs.

## Extend the scorecard

For a generated response, add checks for claim support and question relevance. A judge-based workflow can cost extra model calls and introduce variability. Record the evaluator model, rubric, dataset revision and failed evaluations. Compare a stratified sample with independent human review. An automated evaluation should support diagnosis, not conceal disagreements behind a single average.

## Interview questions

### Can full ID recall guarantee a correct answer?

It establishes that the specified passages were retrieved. They can still be truncated, ignored or misinterpreted before the final response.

### When can low ID precision be misleading?

Another retrieved passage may be a valid alternative missing from the reference set. Review novel high-ranking sources and keep reference labels current.

### How would you penalize irrelevant top-ranked hits more strongly?

Add a rank-sensitive metric such as reciprocal rank or average precision and retain the original order. Set-based overlap alone cannot express that preference.

## Revision

Match the metric to its required fields, pin the implementation, hand-check a small case and report overlap separately from answer support.
