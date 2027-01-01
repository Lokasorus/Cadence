{"id": "llm-pretraining", "p": "ai", "g": "Generative AI", "title": "Pretraining", "level": "Intermediate", "tags": ["Turn documents into a stream of supervised predictions", "LLMs"], "prerequisites": "Tokenization, causal modeling and training splits", "related": ["gen-gpt", "gen-tokenization", "gen-fit"], "sources": {"Hoffmann et al. · Training compute-optimal large language models": "https://arxiv.org/abs/2203.15556", "Kaplan et al. · Scaling laws for neural language models": "https://arxiv.org/abs/2001.08361", "Brown et al. · Language Models are Few-Shot Learners": "https://arxiv.org/abs/2005.14165"}, "date": "2027-01-01", "module": "LLMs"}

## Turn documents into a stream of supervised predictions

Pretraining teaches a language model a broad distribution of sequences before adapting it to a narrower task. In causal pretraining the next observed token supplies a label. Collecting text is only the beginning. Which documents enter the stream, how often they appear and where boundaries fall determine which predictions are rewarded.

## Build a defensible split

Track source provenance, usage permissions and filtering decisions. Remove unsuitable content and protect private information. Group exact duplicates and closely related documents before splitting so repeated passages do not create a misleadingly easy evaluation. Fit data-dependent preprocessing on the training material. Keep validation for development and reserve an independent test set.

After tokenization, place end markers deliberately. A pipeline can concatenate documents into fixed-size training blocks, accepting that the next document can see the previous one. Another can reset attention and position IDs at every document. Merely masking the first label of a new document still allows later positions to read across the boundary. Training and evaluation should agree on this policy.

## Count predictions rather than files

For an isolated document with n text tokens, prepend a start token and append an end token. Shifting once produces n plus one prediction targets. A final short batch may include padding which must be excluded from the loss. Accumulate the sum of valid negative log-likelihoods and divide by the total valid count. An unweighted mean of batch means overemphasizes short batches.

```dot
"Documents" -> "Group duplicates"
"Group duplicates" -> "Training split"
"Group duplicates" -> "Held-out split"
"Training split" -> "Fit token counts"
"Fit token counts" -> "Frozen predictor"
"Held-out split" -> "Score held-out pairs"
"Frozen predictor" -> "Score held-out pairs"
```

## Worked example

Treat each distinct line as a document. A repeated line appears twice in the raw collection. Deduplicate before selecting the final document for validation. Fit a bigram model, which uses only the previous token. Its small context makes it possible to inspect the same shifted objective used by a much larger causal model. Add one count to every eligible next token to avoid zero probability.

## Implementation

Save as `llm-pretraining.py` and run `python llm-pretraining.py` with Python 3.11 or newer.

```python
from collections import Counter, defaultdict
from math import exp, log

docs = ["rain falls", "rain falls", "snow falls", "rain stops", "snow stops"]
unique = list(dict.fromkeys(docs))
train, valid = unique[:-1], unique[-1:]
vocab = sorted({w for d in train for w in d.split()}) + ["END", "UNK"]

def pairs(doc):
    row = ["START"] + [w if w in vocab else "UNK" for w in doc.split()]
    row.append("END")
    return list(zip(row, row[1:]))

counts = defaultdict(Counter)
for doc in train:
    for a, b in pairs(doc):
        counts[a][b] += 1

def probability(a, b):
    row = counts.get(a, Counter())
    return (row[b] + 1) / (sum(row.values()) + len(vocab))

def evaluate(split):
    losses = [-log(probability(a, b)) for d in split for a, b in pairs(d)]
    if not losses:
        raise ValueError("no targets")
    return len(losses), round(exp(sum(losses) / len(losses)), 3)

print("train", evaluate(train), "validation", evaluate(valid))
print(pairs("hail stops"))
assert not set(train).intersection(valid)
assert counts["snow"]["stops"] == 0
assert probability("snow", "stops") == 1/7
assert all(abs(sum(probability(a, w) for w in vocab)-1) < 1e-9
           for a in counts)
```

```text
train (9, 3.373) validation (3, 4.795)
[('START', 'UNK'), ('UNK', 'stops'), ('stops', 'END')]
```

## Reading the result

There are nine training predictions and three validation predictions. Snow occurs as a conditioning token once. It precedes falls, so the unseen transition to stops receives one count divided by one observed count plus six candidate types. A novel word maps to UNK without changing the vocabulary. The model never observes END followed by another document.

## Scale the experiment responsibly

A Transformer replaces the count table with a parameterized function of a longer prefix and uses gradient updates. Under a compute budget, increasing model size can reduce the number of tokens affordable for training. Scaling studies compare configurations under specified data and training assumptions. Their fitted ratios are empirical guidance, not a universal optimum.

Record unique tokens, total tokens processed including repeated epochs, mixture proportions and validation loss by source. A headline loss can improve while performance on a small language community deteriorates. Compare perplexities only with compatible tokenization and boundary policies.

## Interview questions

### Why deduplicate before splitting?

Assigning duplicate paragraphs independently can put the target passage in training and evaluation. Hold clusters together and audit overlaps after preprocessing as well.

### Does pretraining require labeled answers?

Causal prediction derives labels from token order. A later supervised stage can use curated prompt-response pairs to reward a different behavior.

### Why keep an end token?

It gives the model a learned event for completion and supplies a target after the final word. Whether the next document can read earlier text is an additional attention decision.

## Revision

Define corpus provenance, grouping, boundaries and target counts. Train on the training split and normalize evaluation by valid predictions.
