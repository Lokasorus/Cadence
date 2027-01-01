{"id": "gen-cleaning", "p": "ai", "g": "Generative AI", "title": "Cleaning", "level": "Beginner", "tags": ["Normalize text without erasing meaning", "NLP"], "prerequisites": "Strings, character encodings and simple regular expressions", "related": ["gen-nlp", "gen-statistics"], "sources": {"Python · Unicode database": "https://docs.python.org/3/library/unicodedata.html", "NLTK Book · Language processing and Python": "https://www.nltk.org/book/ch01.html", "Hugging Face · Tokenization algorithms": "https://huggingface.co/docs/transformers/tokenizer_summary"}, "date": "2027-01-01", "module": "NLP"}

## Normalize text without erasing meaning

A note search retrieves café when the query came from one keyboard but misses an apparently identical spelling typed on another. A separate cleaning script turns C++ into C and collapses indentation in code snippets. Both problems concern how text is represented, yet they call for different treatment. Some distinctions are incidental encoding choices and others carry the meaning users need.

Text cleaning includes decoding, Unicode normalization, whitespace handling, filtering and sometimes redaction. Each operation belongs to a particular representation and task. Preserve a controlled original where policy permits, then create derived views for indexing, display or modeling. The derived search view should never silently replace the source text used for quotations or code execution.

## Decide which equivalences are intentional

Unicode can represent an accented character as a single precomposed code point or a base character followed by a combining mark. NFC normalizes canonically equivalent sequences and composes where possible. NFD decomposes them. Compatibility forms such as NFKC can also fold visually related symbols that have different original forms. That may help a specific search task while changing mathematical notation or user identifiers.

Case folding supports caseless comparisons more broadly than simple lowercasing. Some mappings change length. Collapsing whitespace removes line and indentation distinctions. Removing punctuation can join tokens and erase abbreviations. Stripping common words indiscriminately may change the meaning of do not share. Choose the smallest transformation justified by the task and evaluate counterexamples.

A search analyzer should apply the same normalization at index and query time. Version it alongside the index. A tokenizer pretrained with a particular normalizer may depend on its exact input distribution. Adding an unrelated cleanup pass changes token boundaries and model behavior. Track source offsets explicitly when an answer must cite the original text.

```dot
"Decoded note" -> "Preserved display text"
"Decoded note" -> "Classify field"
"Classify field" -> "Prose search view"
"Classify field" -> "Verbatim code"
"Prose search view" -> "Index with version"
"Verbatim code" -> "Index with version"
```

## Worked example

The word café occupies four code points in its composed form. Writing the final letter as e followed by a combining acute accent gives five. Both normalize to the same NFC string. UTF-8 byte counts and visible character counts are different concepts. A cursor position measured before normalization may not point to the same source location afterward.

The program compares a conservative prose-search transformation against a punctuation-stripping baseline. It tests that C and C++ remain distinct, a negative instruction keeps its negation and code indentation survives. Idempotence means running the transformation twice gives the same result on the tested examples. That is useful when data may pass through an ingestion retry.

## Implementation

Save as `gen-cleaning.py` and run `python gen-cleaning.py` with Python 3.11 or newer.

```python
import unicodedata as ud
import re

def clean(text, kind):
    if kind == "code":
        return text
    if kind != "prose":
        raise ValueError("unknown field")
    text = ud.normalize("NFC", text)
    text = " ".join(text.casefold().split())
    return ud.normalize("NFC", text)

composed = "caf\u00e9"
decomposed = "cafe\u0301"
print("lengths", len(composed), len(decomposed))
assert composed != decomposed
assert clean(composed, "prose") == clean(decomposed, "prose")
example = "  Do NOT   share C++  "
print(clean(example, "prose"))
unsafe = lambda s: re.sub(r"[^\w\s]", "", s)
print("punctuation collision", unsafe("C++") == unsafe("C"))
assert clean("C++", "prose") != clean("C", "prose")
snippet = "if ready:\n    print(1)"
assert clean(snippet, "code") == snippet
for item in (example, composed, decomposed, "Straße"):
    first = clean(item, "prose")
    assert clean(first, "prose") == first
print("fixture checks passed")
```

```text
lengths 4 5
do not share c++
punctuation collision True
fixture checks passed
```

## Reading the result

The first check reproduces a failure that a visual comparison could miss. NFC makes the two inputs match. The baseline loses the plus signs while the chosen prose view retains them. The code branch intentionally returns its input unchanged. This example already receives decoded Unicode strings. A production decoder must define what happens on malformed byte sequences and avoid silently treating corrupted text as trustworthy.

Normalization requires scanning the input and storing the output. A linear-size working buffer is typical for ordinary text. Long combining sequences require additional care, so impose reasonable document limits and use a maintained library. Streaming a document one small chunk at a time can split a combining sequence across boundaries. Test that streamed and full-document processing agree.

Measure changes in search recall, token counts and collision rate across languages. Include code, names, numbers, right-to-left text and accessibility labels in regression cases. Normalization does not anonymize records. Apply a separately validated privacy policy before sharing source material with a service.

## Interview questions

### Why keep original and normalized representations?

Search needs stable comparisons while display and citation need the author's actual words. Derived forms can change spelling, spacing and length.

### Can a transformation be idempotent yet harmful?

Yes. Removing every punctuation mark twice gives the same result as once, but a single pass can already merge distinct programming language names.

### How should you roll out a different normalization policy?

Version the analyzer, rebuild a separate index and evaluate both with the same query set. Switch index and query processing together and retain a rollback path.

## Revision

Make normalization task-specific. Test canonical equivalents and meaningful differences, preserve required source offsets and version the analyzer with its index.
