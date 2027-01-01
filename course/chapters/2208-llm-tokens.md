{"id": "llm-tokens", "p": "ai", "g": "Generative AI", "title": "Tokens", "level": "Beginner", "tags": ["Reconcile token counts from text to a serialized conversation", "LLMs"], "prerequisites": "Strings, subword tokenization and context budgets", "related": ["gen-bpe", "gen-tokenization", "llm-window"], "sources": {"Hugging Face · Tokenization algorithms": "https://huggingface.co/docs/transformers/tokenizer_summary", "Hugging Face · Chat templates": "https://huggingface.co/docs/transformers/en/chat_templating", "Python · Unicode database": "https://docs.python.org/3/library/unicodedata.html"}, "date": "2027-01-01", "module": "LLMs"}

## Reconcile token counts from text to a serialized conversation

A learner counts four words in a question, yet the model consumes more than four tokens. A visible word may span several pieces. A leading space can be part of a token. The interface may add a user marker, a turn terminator and an assistant prefix. Estimating cost from displayed words alone ignores all three effects.

## Track the units separately

Unicode strings consist of code points. A visible grapheme can contain more than one code point. UTF-8 represents a code point with one or more bytes. A tokenizer maps the resulting text into vocabulary IDs according to its normalization, pre-tokenization and segmentation rules. A control ID may be inserted by a template without corresponding to any user-typed text.

For an exact input count, render the messages using the model's own chat template and tokenizer version. Include tools, attachments represented as model inputs and the generation prefix where relevant. Avoid adding begin or end tokens twice if the template already supplied them. Compare local estimates with reported usage under the same request settings.

## Why separate counts can disagree

Encoding each string independently may discard cross-boundary merges. If the vocabulary contains a piece for a space followed by cat, then tokenizing a space and cat separately may take more positions than their concatenation. For a multibyte character, individual byte tokens can be invalid UTF-8 on their own. Combine bytes before decoding them for display.

```dot
"Visible message" -> "UTF-8 bytes"
"UTF-8 bytes" -> "Vocabulary pieces"
"Role and end IDs" -> "Chat input"
"Vocabulary pieces" -> "Chat input"
"Chat input" -> "Count positions"
```

## Worked example

Build a small byte tokenizer with single-byte fallback and two additional pieces for cat and space-cat. Reserve IDs above those pieces for chat control. In cat cat the two words occupy two tokens because the second piece includes the space. A plain ASCII space by itself still costs one. Compare a composed accented character with its decomposed form.

## Implementation

Save as `llm-tokens.py` and run `python llm-tokens.py` with Python 3.11 or newer.

```python
import unicodedata

pieces = {bytes([i]): i for i in range(256)}
pieces.update({b"cat": 256, b" cat": 257})
inverse = {v: k for k, v in pieces.items()}
USER, END, ASSISTANT = 258, 259, 260

def encode(text):
    data, pos, ids = text.encode("utf-8"), 0, []
    while pos < len(data):
        for width in range(min(4, len(data)-pos), 0, -1):
            piece = data[pos:pos+width]
            if piece in pieces:
                ids.append(pieces[piece])
                pos += width
                break
    return ids

def decode(ids):
    return b"".join(inverse[i] for i in ids).decode("utf-8")

text = "cat cat"
message = [USER, *encode(text), END, ASSISTANT]
print(message, len(message))
accent = "\u00e9"
for s in [accent, unicodedata.normalize("NFD", accent), "cat ", " cat"]:
    print(len(s), len(s.encode()), encode(s))
    assert decode(encode(s)) == s
assert len(encode(" ") + encode("cat")) > len(encode(" cat"))
assert encode("") == [] and decode(encode(text)) == text
```

```text
[258, 256, 257, 259, 260] 5
1 2 [195, 169]
2 3 [101, 204, 129]
4 4 [256, 32]
4 4 [257]
```

## Reading the result

The serialized request contains five positions, including three control IDs. Composed e-acute occupies two byte tokens. Its decomposed equivalent occupies three. Unicode normalization could align them, but changing the text can alter offsets and exact-match behavior. Apply only the transformations expected by the model and retain the original where fidelity matters.

The implementation uses longest match over a fixed miniature vocabulary. Real BPE tokenizers use ranked merges, and other families can make different choices. Its counts illustrate mechanics and cannot price a request to a particular model. A byte fallback guarantees the loop can advance for every byte of valid encoded text.

## Operational consequences

Measure distributions by language, document type and formatting. Source code and tables can have token-to-character ratios very different from prose. Store the tokenizer revision with cached counts and recompute after a model migration. For streaming output use an incremental decoder that can buffer partial characters.

## Interview questions

### Is a token always a word?

It can be a fragment, punctuation, a word with preceding whitespace, a byte or a control marker. Its ID is meaningful only with the corresponding vocabulary.

### Why might token counts change after a template update?

New delimiters, tool schemas or a changed generation prefix alter the input even if the visible conversation is identical. Compare the final ID lists.

### Does shortening text always reduce tokens?

Deleting a character can break a frequent merged piece into several pieces. Re-encode the result and check it against the actual limit.

## Revision

Count the model's serialized IDs. Keep text, bytes, code points, vocabulary pieces and control tokens distinct.
