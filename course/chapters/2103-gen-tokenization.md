{"id": "gen-tokenization", "p": "ai", "g": "Generative AI", "title": "Tokenization", "level": "Beginner", "tags": ["Keep token boundaries, vocabulary IDs and padding consistent", "NLP"], "prerequisites": "Unicode strings, arrays and word counts", "related": ["gen-cleaning", "gen-nlp", "gen-matrices"], "sources": {"Hugging Face · Tokenization algorithms": "https://huggingface.co/docs/transformers/tokenizer_summary", "NLTK Book · Language processing and Python": "https://www.nltk.org/book/ch01.html", "Python · Unicode database": "https://docs.python.org/3/library/unicodedata.html"}, "date": "2027-01-01", "module": "NLP"}

## Keep token boundaries, vocabulary IDs and padding consistent

A user pastes a short technical question into a language model. The interface reports more tokens than words. Another model splits the same input differently. A tokenizer defines the actual units a model reads and generates. Those units may be words, punctuation, subword fragments, characters, bytes or a combination. A price or context limit expressed in tokens therefore depends on the tokenizer and its version.

Text preprocessing can include normalization, an initial split, subword segmentation and mapping each token to an integer. A model then uses those integers to look up learned rows. Token ID 42 has meaning only under the vocabulary used to train that lookup table. Reordering a vocabulary while reusing old embeddings can silently swap concepts even when every tensor shape remains valid.

## Compare segmentation choices

A word vocabulary yields short sequences for familiar text but struggles with novel spellings and compounds. A character vocabulary covers more combinations with fewer entries while often creating longer sequences. A complete byte vocabulary can represent any encoded byte sequence. Learned subwords trade a larger vocabulary for shorter frequent sequences. Some tokenizers encode whitespace as part of a token and some apply normalization that cannot be reversed exactly.

Introduce special IDs for padding, unknown input and sequence boundaries only according to the model's contract. A padding mask tells an attention layer which positions are real. A loss mask controls which targets count toward training. They solve different problems. A padding ID by itself cannot force every layer to ignore that position.

The small tokenizer below uses a fixed English vocabulary, a word-and-punctuation pattern and greedy longest-prefix matching within each piece. It stores original character spans separately. This transparent example demonstrates segmentation and batching. A real model must use its own published tokenizer and special-token settings.

```dot
"replay!" -> "replay and punctuation"
"replay and punctuation" -> "re, play, !"
"re, play, !" -> "IDs 2, 3, 4"
"IDs 2, 3, 4" -> "Batch with padding"
"Batch with padding" -> "Valid-position mask"
```

## Worked example

Let zero mean padding and one mean an unknown character. Assign IDs two through five to re, play, exclamation mark and ing. The string replay! becomes three tokens. The string playing becomes two. To form a rectangular batch of shape (2,3), add a zero at the end of the shorter row and mark only its first two positions valid.

Suppose a downstream operation averages one scalar per token, with values ten and twenty for the shorter sequence. Dividing their sum by the padded length gives ten, whereas the intended average is fifteen. The denominator must count real positions. Likewise, the last meaningful token is at position one for the second row, even though the allocated array extends to position two.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-tokenization.py` and run `python gen-tokenization.py` with Python 3.11 or newer.

```python
import re
import numpy as np

vocab = {"[PAD]": 0, "[UNK]": 1, "re": 2, "play": 3, "!": 4, "ing": 5}
pieces = sorted(["re", "play", "!", "ing"], key=len, reverse=True)

def encode(text):
    result = []
    for match in re.finditer(r"\w+|[^\w\s]", text):
        pos = match.start()
        while pos < match.end():
            token = next((p for p in pieces if text.startswith(p, pos, match.end())), None)
            end = pos + (len(token) if token else 1)
            result.append((vocab.get(token, 1), pos, end))
            pos = end
    return result

texts = ["replay!", "playing"]
encoded = [encode(text) for text in texts]
width = max(map(len, encoded))
ids = np.zeros((len(texts), width), dtype=np.int64)
for i, row in enumerate(encoded):
    ids[i, :len(row)] = [item[0] for item in row]
mask = ids != vocab["[PAD]"]
print("ids", ids.tolist())
print("lengths", mask.sum(axis=1).tolist())
assert encoded[0][1] == (3, 2, 6)
assert encode("?") == [(1, 0, 1)]
assert encode("") == []
values = np.array([[1., 2., 3.], [10., 20., 0.]])
assert mask.any(axis=1).all()
print("means", ((values*mask).sum(axis=1) / mask.sum(axis=1)).tolist())
```

```text
ids [[2, 3, 4], [3, 5, 0]]
lengths [3, 2]
means [2.0, 15.0]
```

## Reading the result

The second token in replay! covers the half-open character interval from two to six. Token spans omit whitespace because of the initial split, so the IDs alone cannot reconstruct original formatting. Unknown characters advance one position to prevent an infinite loop. Empty input yields no pieces. A real batch needs an explicit empty-input policy before pooling.

The naive matcher checks up to V pieces at each position with comparison cost up to the longest piece length. A trie or optimized tokenizer can avoid scanning the vocabulary repeatedly. A longer token sequence increases dense attention score storage quadratically with length. Measure token counts across languages, scripts and code samples. Keep private text local when estimating budgets whenever possible.

## Interview questions

### Why can replacing the tokenizer break a trained model?

The model learned associations between token IDs and embedding rows. A different segmentation or ID order changes its inputs even if the raw text is the same.

### Why preserve offsets alongside IDs?

Search highlights, extractive answers and span labels must map back to source text. Normalization can change length, so coordinate systems must be explicit.

### Can a model skip padding simply by making its embedding zero?

Bias terms, positional information and attention can still let padded positions affect later operations. Use the required masks and verify that adding padding does not change valid outputs.

## Revision

Tokenization defines the model's discrete input contract. Preserve vocabulary identity, offsets, special tokens and masks, then check lengths with the actual tokenizer.
