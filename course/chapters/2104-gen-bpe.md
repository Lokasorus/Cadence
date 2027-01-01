{"id": "gen-bpe", "p": "ai", "g": "Generative AI", "title": "BPE", "level": "Intermediate", "tags": ["Learn an ordered vocabulary by merging adjacent symbols", "NLP"], "prerequisites": "Tokenization, frequency tables and strings", "related": ["gen-tokenization", "gen-nlp"], "sources": {"Sennrich, Haddow and Birch · Subword units": "https://arxiv.org/abs/1508.07909", "Hugging Face · Tokenization algorithms": "https://huggingface.co/docs/transformers/tokenizer_summary"}, "date": "2027-01-01", "module": "NLP"}

## Learn an ordered vocabulary by merging adjacent symbols

A search assistant learns from hundreds of occurrences of play, player and playing. A word vocabulary spends three entries and has no direct way to represent replaying if it never appeared. A character vocabulary can spell the new word but spends a separate position on every letter. Byte pair encoding (BPE) spends its vocabulary budget on repeated sequences. A common stem can occupy one position while a rare extension uses several.

## Training changes the units being counted

Begin with a sequence of base symbols per word and a frequency for each word type. Count every adjacent pair, multiplying each occurrence by the word frequency. Pick the most frequent pair, give its concatenation a new identity, and replace nonoverlapping occurrences from left to right. Update pair counts on the changed sequences. Record the merge in a ranked list. Stop when the budget runs out or no eligible pair remains.

The ranked list matters at inference. Given unseen text, apply learned merges in priority order wherever they fit. Recomputing frequencies on a user's prompt would make token IDs depend on the request and break compatibility with the model. Ties during training also need a reproducible policy.

## Choose the alphabet first

This classroom tokenizer operates within words on characters. A real pipeline defines normalization, whitespace and word boundaries before merging. A byte-level variant can begin with all 256 byte values and encode new Unicode strings through their bytes. Some individual tokens may then cover only part of a character. Decode the combined byte sequence before displaying text.

```dot
"play x3, player x2, day, re" -> "Count adjacent pairs"
"Count adjacent pairs" -> "Merge a + y"
"Merge a + y" -> "Recount new neighbors"
"Recount new neighbors" -> "Save ordered rules"
```

## Worked example

Train on play three times, player twice and day once. The pairs pl and la each get five votes. The pair ay gets six. After merging ay, both pl and l followed by ay have five votes. Lexicographic order chooses l followed by ay. The third merge combines p with lay. A separate observation of re lets the alphabet cover replay without teaching the full word.

## Implementation

Save as `gen-bpe.py` and run `python gen-bpe.py` with Python 3.11 or newer.

```python
from collections import Counter

def merge(seq, pair):
    result = []
    i = 0
    while i < len(seq):
        if seq[i:i+2] == pair:
            result.append("".join(pair))
            i += 2
        else:
            result.append(seq[i])
            i += 1
    return tuple(result)

def fit(words, budget):
    rows = [(tuple(w), count) for w, count in words.items()]
    rules = []
    for _ in range(budget):
        counts = Counter()
        for seq, weight in rows:
            for pair in zip(seq, seq[1:]):
                counts[pair] += weight
        if not counts:
            break
        best = min(counts, key=lambda p: (-counts[p], p))
        rules.append(best)
        rows = [(merge(s, best), w) for s, w in rows]
    return rules

words = {"play": 3, "player": 2, "day": 1, "re": 1}
rules = fit(words, 3)
print(rules)
tokens = tuple("replay")
for rule in rules:
    tokens = merge(tokens, rule)
print(tokens)
assert tokens == ("r", "e", "play")
assert merge(tuple("aaa"), ("a", "a")) == ("aa", "a")
assert fit({"a": 20}, 5) == []
```

```text
[('a', 'y'), ('l', 'ay'), ('p', 'lay')]
('r', 'e', 'play')
```

## Reading the result

The model can now reuse play inside replay even though replay was absent from training. The program assumes the test word is covered by the training alphabet. It returns pieces, which a production tokenizer would map through a fixed ID table. It has no special control tokens.

The assertion about merging aaa illustrates a subtle difference between counting and replacing. In aaa, two windows vote for aa. The two windows share a letter, so only one replacement fits. The simple trainer scans all rows for each merge. Counting symbol operations this costs at most the initial number of stored symbols times the merge budget, plus string and dictionary costs. Larger trainers update affected neighbors incrementally.

Evaluate average and tail tokens per document on held-out languages and on code. Larger vocabularies may shorten sequences while growing the input embedding and output classifier. Fewer tokens alone do not establish better task quality.

## Interview questions

### Can the vocabulary alone reproduce a BPE tokenizer?

A set of strings loses merge priorities. Overlapping candidates such as ab and bc can segment abc differently. Save the ordered rules and the preprocessing and special-token configuration alongside IDs.

### Why train on types with weights?

A repeated word contributes the same neighbors each time. Counting it once with its multiplicity saves scanning duplicate text while preserving pair frequencies when merges stay inside words.

### Does a learned merge imply a meaningful morpheme?

Frequency is the objective. A frequent symbol may be a stem, a fragment crossing a linguistic boundary or punctuation. Inspect segmentation on domain examples before interpreting it.

## Revision

Count weighted neighbors, merge without overlap and save the order. Preserve the base alphabet, boundary policy and ID mapping at inference.
