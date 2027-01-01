{"id": "project-papers", "p": "ai", "g": "Generative AI", "title": "Research papers", "level": "Advanced", "tags": ["Compare research findings without losing the experiment", "Projects"], "prerequisites": "Citation checks, numeric metrics and retrieval", "related": ["rag-citations", "rag-evaluation", "ai-guardrails"], "sources": {"Crossref · Retrieving metadata through the REST API": "https://www.crossref.org/documentation/retrieve-metadata/rest-api/", "Maynez et al. · Faithfulness and factuality in abstractive summarization": "https://arxiv.org/abs/2005.00661", "Gao et al. · Enabling large language models to generate text with citations": "https://arxiv.org/abs/2305.14627"}, "date": "2027-01-01", "module": "Projects"}

## Compare research findings without losing the experiment

A research assistant reads two papers. One reports 86 percent on a private benchmark. The other reports 82 percent on a public test set. It is tempting to generate “the first method wins by four points”. A reader cannot tell whether the method changed or whether the questions were easier. The comparison needs a description of the experiment attached to every number.

Build a reading assistant with three kinds of records. A work record identifies a paper. An edition record identifies which version was read. A claim record links a result to a page, an excerpt and the conditions under which the result was observed. A bibliographic service can resolve identifiers and titles. It usually cannot establish which experimental conditions apply to a cell deep inside a table.

## Define the unit of comparison

Extract the benchmark version, test split, evaluation protocol, metric and unit before ranking anything. Establish whether smaller or larger is better. Record zero-shot and few-shot settings separately, even on identical test sets. A reviewed correction should supersede the earlier result for the same experiment while preserving a history of edits.

The project uses controlled result sentences and a narrow grammar. A model could propose these records from paragraphs and captions. A deterministic checker then validates source locations and required fields. A reviewer still needs to resolve ambiguous table headings and verify that the cited text supports the interpretation.

```dot
"Paper editions" -> "Locate result lines"
"Locate result lines" -> "Verify source span"
"Verify source span" -> "Select current edition"
"Select current edition" -> "Group by protocol"
"Group by protocol" -> "Cited differences"
"Group by protocol" -> "Separate evidence"
```

## Worked example

In a synthetic collection, Paper A corrects an accuracy from 84 to 82 percent. Paper B reports 85 percent under the same protocol. Paper C reports 91 on another split. Extract results from the supplied pages, retire the earlier edition and generate a comparison that names its evidence. All measurements below are invented to test the software.

## Implementation

Save as `project-papers.py` and run `python project-papers.py` with Python 3.11 or newer.

```python
import re
from collections import defaultdict
from decimal import Decimal

papers = {
    ("A", 1): ["Draft", "Atlas2 test zero accuracy 84%"],
    ("A", 2): ["Revision", "Atlas2 test zero accuracy 82%"],
    ("B", 1): ["Atlas2 test zero accuracy 85%"],
    ("C", 1): ["Atlas2 dev zero accuracy 91%"],
}
grammar = re.compile(r"(\w+) (test|dev) (zero|few) (accuracy) (\d+(?:\.\d+)?)%")

def evidence(archive):
    latest = {}
    for work, version in archive:
        latest[work] = max(version, latest.get(work, 0))
    groups = defaultdict(list)
    for work, version in sorted(latest.items()):
        for page, text in enumerate(archive[work, version], 1):
            for match in grammar.finditer(text):
                benchmark, split, setting, metric, number = match.groups()
                value = Decimal(number)
                if not 0 <= value <= 100:
                    raise ValueError("check percent")
                start, end = match.span()
                quote = archive[work, version][page-1][start:end]
                assert quote == match.group()
                key = benchmark, split, setting, metric
                source = f"{work} v{version} p{page}"
                groups[key].append((value, source, quote))
    return groups

def summarize(groups):
    for key, rows in sorted(groups.items()):
        print(" ".join(key))
        for score, source, quote in sorted(rows):
            print(source, "-", quote)
        if len(rows) == 2 and rows[0][1].split()[0] != rows[1][1].split()[0]:
            low, high = sorted(rows)
            print(high[1], "minus", low[1], "=", high[0]-low[0], "points")
        else:
            print("No pairwise comparison")

groups = evidence(papers)
summarize(groups)
assert sorted(v for rows in groups.values() for v, _, _ in rows) == [82, 85, 91]
assert not evidence({("D", 1): ["No published metric"]})
```

```text
Atlas2 dev zero accuracy
C v1 p1 - Atlas2 dev zero accuracy 91%
No pairwise comparison
Atlas2 test zero accuracy
A v2 p2 - Atlas2 test zero accuracy 82%
B v1 p1 - Atlas2 test zero accuracy 85%
B v1 p1 minus A v2 p2 = 3 points
```

## Reading the result

The development result is printed under its own heading. The test comparison uses the corrected second edition and reports three percentage points. A relative increase would divide three by 82 before converting to a percentage. It answers a different question. Neither calculation establishes statistical significance. A paired test could require the original per-item predictions.

The program picks the newest paper before extraction. If a correction drops the table entirely, the previous claim disappears from the current summary. A review queue should distinguish withdrawn evidence from extraction failures. Preserve all editions and set an explicit policy for accepted versions.

## Evaluate on difficult material

Create a reviewed set with tables that share captions, repeated acronyms, metric arrows, error bars and contradictory conclusions. Score exact numeric extraction, correct attribution and inappropriate comparisons separately. Citation coverage alone can hide a system that cites a real source next to an unsupported claim. A compact reading view should let the learner open the excerpt, inspect the experimental conditions and see what remains unresolved.

## Interview questions

### Why can two papers using the same named dataset still be incomparable?

A different split, prompt, sampling procedure or scoring implementation can change the task. Compare the protocol before interpreting a difference.

### How would you handle two results from the same paper?

Store the method and configuration as part of the experiment identity. Decide whether the user wants an ablation within one paper or an independent comparison.

### What should a summarizer do when an abstract and a table disagree?

Display both excerpts with the edition and location. Check for errata and send the conflict to review before publishing a single value.

## Revision

Attach numbers to source spans and experimental conditions. Check editions and units, separate incompatible groups and avoid unsupported claims of superiority.
