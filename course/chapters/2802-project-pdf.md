{"id": "project-pdf", "p": "ai", "g": "Generative AI", "title": "PDF Q&A", "level": "Intermediate", "tags": ["Answer a question with a page a reader can check", "Projects"], "prerequisites": "Text extraction, retrieval and source attribution", "related": ["rag-loading", "rag-citations", "rag-answer"], "sources": {"pypdf · Extract text from a PDF": "https://pypdf.readthedocs.io/en/stable/user/extract-text.html", "ReportLab · Graphics and text with pdfgen": "https://docs.reportlab.com/reportlab/userguide/ch2_graphics/", "Gao et al. · Enabling large language models to generate text with citations": "https://arxiv.org/abs/2305.14627"}, "date": "2027-01-01", "module": "Projects"}

## Answer a question with a page a reader can check

A student has several versions of the same laboratory handbook. Searching for “deadline” returns a list of pages, but the student needs the exact rule that applies to rechecks. A useful answer includes the supporting sentence, the file revision and the page on which the sentence appeared. A fluent guess about a deadline has little value.

A PDF describes how marks appear on a page. Some files store characters in a convenient order. Others draw individual glyphs at positions, embed scanned photographs or mix two columns. A text extractor may return an empty string or put adjacent columns on one line. Start with a known document and inspect its extracted text before measuring retrieval.

## Preserve the path back to the file

Record a physical page number while iterating the pages. A document's printed numbering can differ because a cover or contents pages come first. When useful, store both labels and clearly identify which one a citation uses. A new edition should receive a new revision identity so a saved answer can still be audited.

This project uses extractive question answering. It returns a sentence already present in a document. This makes a useful baseline for evaluating a later generative version. A generated paraphrase may combine multiple sentences and needs a support check for every material claim.

```dot
"Two-page PDF" -> "Read each page"
"Read each page" -> "Sentence and page"
"Question terms" -> "Find evidence"
"Sentence and page" -> "Find evidence"
"Find evidence" -> "Quote with source" [label="unique"]
"Find evidence" -> "Ask for detail" [label="unclear"]
```

## Worked example

Generate a handbook with two different deadlines. Opening a new page in the PDF writer ensures the two rules have different physical locations. Require all distinctive query words to occur in one sentence. A question about an absent appeals rule should return no evidence. A broad question about a deadline should identify ambiguity.

## Implementation

Install the required packages in a virtual environment with `python -m pip install reportlab==5.2.0 pypdf==7.1.1`.

Save as `project-pdf.py` and run `python project-pdf.py` with Python 3.11 or newer.

```python
# dependency reportlab==5.2.0 pypdf==7.1.1
from io import BytesIO
import re
from reportlab.pdfgen.canvas import Canvas
from pypdf import PdfReader

def handbook():
    buffer = BytesIO()
    writer = Canvas(buffer)
    for rule in ["The submission deadline is Monday.",
                 "The recheck deadline is Friday."]:
        writer.drawString(50, 750, "Lab handbook")
        writer.drawString(50, 700, rule)
        writer.showPage()
    writer.save()
    buffer.seek(0)
    return buffer

def extract(stream, revision):
    rows, unread = [], []
    for page, obj in enumerate(PdfReader(stream).pages, start=1):
        text = obj.extract_text() or ""
        if not text.strip():
            unread.append(page)
        for line in text.splitlines():
            if line.strip().endswith("."):
                rows.append((revision, page, line.strip()))
    return rows, unread

def terms(text):
    skip = {"what", "is", "the", "when", "for", "a"}
    return set(re.findall(r"[a-z]+", text.lower())) - skip

def answer(question, rows):
    need = terms(question)
    hits = [r for r in rows if need and need <= terms(r[2])]
    if not hits:
        return "No evidence"
    if len(hits) > 1:
        return "Which rule?"
    rev, page, sentence = hits[0]
    return f"{sentence} [{rev}, PDF page {page}]"

rows, unread = extract(handbook(), "lab-v3")
assert len(rows) == 2 and not unread
for q in ["When is the recheck deadline?", "Appeals deadline?", "Deadline?"]:
    print(answer(q, rows))
assert answer("submission deadline", rows).endswith("PDF page 1]")
assert answer("what is the", rows) == "No evidence"
```

```text
The recheck deadline is Friday. [lab-v3, PDF page 2]
No evidence
Which rule?
```

## Reading the result

The writer produces real PDF bytes in memory. The extractor records the first sentence on physical page one and the second on page two. The recheck query leaves the terms `recheck` and `deadline`. Both occur on page two. Only one occurs on page one. The general question matches both, so the program requests clarification.

The simple line rule assumes each sentence ends with a period and fits on one line. A wrapped sentence violates that assumption. Preserve layout coordinates, join lines into paragraphs within a column and split paragraphs into passages with page spans for real manuals. Use OCR for image-only pages and carry uncertainty forward. A failed page extraction should be reported as incomplete coverage.

## Evaluate the whole answer

Use a test set containing exact words, paraphrases, repeated clauses, revised deadlines and questions without evidence. Measure extraction coverage, correct-page retrieval and answer support separately. A missing page calls for an ingestion fix. A missing synonym calls for a retrieval change. A hallucinated number despite a correct page calls for stricter answer verification.

For larger collections, precompute terms and index them by document revision and page. The demonstration scans each row for each query. An inverted index can intersect posting lists before any expensive reranking. Apply document access restrictions before returning snippets or sending them to a model.

## Interview questions

### Why can a PDF viewer find a word that the extractor misses?

The viewer may use different character mappings or an OCR layer. Inspect the page's text objects and compare extracted text with the visual page.

### Does a correct page number prove a generated answer?

The cited sentence must actually support the claim. A page may discuss a different group, an old rule or an exception.

### How would you support a rule spanning two pages?

Use adjacent passages with recorded page ranges, preserve section identity, and cite both locations when the answer depends on both fragments.

## Revision

Retain source identity during extraction. Check incomplete pages, ambiguous retrieval and unsupported questions before trusting a generated answer.
