{"id": "rag-evaluation", "p": "ai", "g": "Generative AI", "title": "Evaluation", "level": "Intermediate", "tags": ["Measure where the evidence disappears between retrieval and answer", "RAG"], "prerequisites": "Retrieval metrics, source support and answer coverage", "related": ["rag-citations", "rag-retrieval", "llm-evaluation"], "sources": {"Es et al. · Ragas": "https://arxiv.org/abs/2309.15217", "Gao et al. · Enabling large language models to generate text with citations": "https://arxiv.org/abs/2305.14627", "OpenAI API · Evaluation best practices": "https://platform.openai.com/docs/guides/evaluation-best-practices"}, "date": "2027-01-01", "module": "RAG"}

## Measure where the evidence disappears between retrieval and answer

A user reports a wrong deadline. The search results include the right source, yet the final answer quotes a different date. Improving the retriever may do nothing if the context packer dropped the passage or the generator misread it. A RAG evaluation should follow one question through every stage.

## Build a reference case

Record the question, permitted corpus snapshot, required source IDs or spans, acceptable answer facts and whether the question is answerable. Keep the candidate IDs, packed source IDs, generated claims and citations for the same request. For claims with several valid sources, distinguish alternatives from jointly necessary evidence. For open-ended questions, allow multiple valid phrasings.

Candidate recall compares retrieved references with the required set. Packed recall repeats that comparison after context construction. Claim support asks whether generated assertions follow from the included evidence. Answer completeness asks which required facts were actually supplied. A response can be fully faithful and still incomplete. A correct unsupported guess is also possible.

```math
\operatorname{retained\ recall}=\frac{|G\cap P|}{|G|},\qquad
\operatorname{support}=\frac{\#\text{supported claims}}{\#\text{claims made}}
```

G is a nonempty set of required sources and P is the set that survived packing. If there are no generated claims, support is undefined. Evaluate abstention separately on answerable and unanswerable cases. Avoid treating silence as a perfectly grounded answer.

```dot
"Question and gold IDs" -> "Candidate recall"
"Candidate recall" -> "Packed recall"
"Packed recall" -> "Supported claims"
"Supported claims" -> "Answer completeness"
"Unanswerable cases" -> "Abstention checks"
```

## Worked example

Use one required source for the due date and one for the submission format. Each source supplies exactly one canonical fact. Compare a retrieval miss, a packing miss, an invented date and a fully supported response. Score the same four columns for each run so the stage responsible for the change is obvious.

## Implementation

Save as `rag-evaluation.py` and run `python rag-evaluation.py` with Python 3.11 or newer.

```python
facts = {"A": "Friday", "B": "PDF", "C": "Room 7"}
gold = {"A", "B"}
expected = {facts[k] for k in gold}

def grade(candidates, packed, claims):
    candidates, packed = set(candidates), set(packed)
    if not packed <= candidates:
        raise ValueError("unretrieved source")
    available = {facts[k] for k in packed}
    support = (sum(c in available for c in claims)/len(claims)
               if claims else None)
    return (len(gold & candidates)/len(gold),
            len(gold & packed)/len(gold), support,
            len(expected & set(claims))/len(expected))

runs = {
    "miss": ("AC", "AC", ["Friday"]),
    "packing": ("ABC", "A", ["Friday"]),
    "generation": ("AB", "AB", ["Monday", "PDF"]),
    "complete": ("ABC", "AB", ["Friday", "PDF"])}
for label, run in runs.items():
    print(label, grade(*run))
assert grade(*runs["packing"]) == (1., .5, 1., .5)
assert grade("AB", "AB", [])[2] is None
assert grade("ABC", "ABC", ["Room 7"])[2:] == (1., 0.)
```

```text
miss (0.5, 0.5, 1.0, 0.5)
packing (1.0, 0.5, 1.0, 0.5)
generation (1.0, 1.0, 0.5, 0.5)
complete (1.0, 1.0, 1.0, 1.0)
```

## Reading the result

The first two answers are identical. The traces show that only the second retriever found both required passages. The third run preserves all evidence yet invents Monday. The last assertion illustrates a faithful answer that addresses neither requirement. A metric that rewards support alone cannot distinguish relevance.

This evaluator uses exact strings and one fact per source. For free text, annotate atomic claims and verify them against passages, preserving units, scope and time. Calibrate automated judgments against human labels. A partially labeled reference set can incorrectly penalize a new source that supports the same claim. Keep an adjudication process for newly discovered evidence.

## Compare systems fairly

Freeze the corpus and query set, change one component at a time and record paired outcomes. Report latency and cost alongside quality and show worst-performing categories. Track empty retrieval, unnecessary abstention and unsupported answers on questions with no evidence. After a corpus update, rerun time-sensitive cases with the new effective dates.

## Interview questions

### Why grade the packed context separately?

The retriever can return a correct passage that is later displaced by longer or redundant text. Measuring only retrieval and final answers hides this loss.

### What if a fact requires two documents?

Define a joint evidence requirement and mark the fact supported only when both necessary pieces are present. A single-hit metric can overstate success on multi-hop questions.

### How would you tell whether a model used the evidence?

Change a controlled source fact while keeping the question fixed and test the response against both versions. Also include a missing-source version to test abstention.

## Revision

Keep one trace per question. Compare retrieved and packed evidence, then score claim support, answer completeness and abstention independently.
