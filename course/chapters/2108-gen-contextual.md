{"id": "gen-contextual", "p": "ai", "g": "Generative AI", "title": "Contextual embeddings", "level": "Intermediate", "tags": ["Represent a word occurrence using its sentence", "NLP"], "prerequisites": "Token embeddings, cosine similarity and vector addition", "related": ["gen-embeddings", "gen-word2vec", "cosine"], "sources": {"Peters et al. · Deep contextualized word representations": "https://arxiv.org/abs/1802.05365", "Devlin et al. · BERT": "https://arxiv.org/abs/1810.04805"}, "date": "2027-01-01", "module": "NLP"}

## Represent a word occurrence using its sentence

A customer wants a bank near a river. A second customer wants a bank for a loan. Mapping every occurrence of bank to one vocabulary row makes the initial representation identical. A contextual encoder produces a vector for each position after processing evidence from the sequence. The same starting row can move in different directions.

Formally the input to a layer is a sequence of vectors. Its output at position t is a function of the positions that layer is allowed to read. A left-to-right model sees the prefix. A bidirectional text encoder can use both sides. The distinction matters when the disambiguating word arrives later. A streaming system either waits for that evidence or revises its estimate.

## Choose the representation for the question

ELMo learned language representations from forward and backward recurrent networks. A downstream task could learn a weighted mixture of layers with an overall scale. BERT uses a bidirectional Transformer encoder. Both make context available, although their training objectives and mixing mechanisms differ. The best layer depends on whether a task needs local grammar, a named entity or sentence-level meaning.

There are two separate aggregation choices. First combine pieces that correspond to the target span. Then decide whether the downstream task wants that span or a representation of the full input. Averaging every token in two long documents can hide a change in the one word being compared.

```dot
"bank near river" -> "Add river evidence"
"bank for loan" -> "Add loan evidence"
"bank lookup" -> "Add river evidence"
"bank lookup" -> "Add loan evidence"
"Add river evidence" -> "Water sense"
"Add loan evidence" -> "Finance sense"
```

## Worked example

Make the features inspectable. Assign water and finance separate axes and give bank a small third coordinate for its lexical identity. Add neighboring features to the target. Compare the result with two unit prototypes by cosine. This fixed window rule isolates the effect of context. It has no learned parameters and cannot infer that an unfamiliar word is a synonym.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-contextual.py` and run `python gen-contextual.py` with Python 3.11 or newer.

```python
import numpy as np

lex = {"bank": [0., 0., .5], "river": [1., 0., 0.],
       "loan": [0., 1., 0.], "near": [0., 0., 0.],
       "for": [0., 0., 0.]}
anchors = np.eye(3)[:2]

def encode(text, causal=False):
    words = text.split()
    pos = words.index("bank")
    stop = pos + 1 if causal else pos + 3
    rows = [lex[w] for w in words[max(pos-2, 0):stop]]
    vector = np.sum(rows, axis=0)
    return vector / np.linalg.norm(vector)

def classify(v):
    water, finance = anchors @ v
    if abs(water - finance) < .1:
        return "uncertain"
    return "water" if water > finance else "finance"

a, b = "bank near river", "bank for loan"
for t in (a, b, "bank", "river bank loan"):
    print(t, classify(encode(t)))
print(round(float(encode(a) @ encode(b)), 2))
assert np.array_equal(encode(a, True), encode(b, True))
assert classify(encode(b)) == "finance"
```

```text
bank near river water
bank for loan finance
bank uncertain
river bank loan uncertain
0.2
```

## Reading the result

The two full vectors share a dot product of 0.25 before normalization. Their squared lengths are each 1.25, giving cosine 0.2. In prefix mode both reduce to the same normalized lexical direction. Without evidence or with equal evidence the decision rule abstains. The margin is an illustrative threshold, without probability calibration.

## Validate what the encoder learned

Test minimal pairs that keep the target token constant and change a single cue, then test paraphrases that preserve the sense. A useful representation should respond to the former while tolerating the latter. Inspect examples where the rule fails, such as a loan officer standing by the river. Real encoders can learn to weight cues, but apparent separation on a few selected pairs is weak evidence of generalization.

Cache contextual outputs by input, model version, layer and masking policy. A cache keyed only by word ID would silently erase the distinction the encoder supplies.

## Interview questions

### Can a causal encoder disambiguate bank?

It can use evidence on its left such as river bank. For bank near river the earlier hidden state remains ambiguous even when a later state can represent the whole phrase.

### How would you align a split word?

Keep character offsets from tokenization, collect overlapping pieces and pool those states. Handle truncation explicitly so a partial word does not pass as a complete span.

### Why can a contextual model still perform poorly at semantic search?

Its training may reward local token prediction without aligning pooled sentence vectors. Evaluate on labeled query-document pairs and consider a retrieval-trained encoder.

## Revision

Identify the target span, the visible context, the chosen layer and pooling rule. Test both sense changes and meaning-preserving changes.
