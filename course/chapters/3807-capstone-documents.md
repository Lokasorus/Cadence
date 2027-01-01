{"id": "capstone-documents", "p": "ai", "g": "Agentic AI", "title": "Document processing", "level": "Advanced", "tags": ["Route document pages through extraction, reconciliation and review", "Projects"], "prerequisites": "PDF extraction, validation and review gates", "related": ["project-pdf", "agentprod-injection", "multi-workers"], "sources": {"pypdf · Extracting text from PDFs": "https://pypdf.readthedocs.io/en/stable/user/extract-text.html", "OpenAI · Safety for agent workflows": "https://platform.openai.com/docs/guides/agent-builder-safety", "Pydantic · JSON Schema": "https://docs.pydantic.dev/latest/concepts/json_schema/"}, "date": "2027-01-01", "module": "Projects"}

## Route document pages through extraction, reconciliation and review

A department receives PDF supply requests. Each page lists a request ID, a quantity, a unit cost in credits and a total. A useful assistant can prepare structured records and flag discrepancies without updating inventory. A confident-looking extraction is insufficient when a single digit changes the amount.

Give each page a locator and a state. A text extractor produces candidate lines. A parser accepts exactly the expected fields and rejects duplicates. A domain verifier recomputes the total. A coordinator directs pages with missing text, ambiguous fields or inconsistent totals to review. Only a validated record becomes a draft.

## Preserve evidence throughout the pipeline

PDF text is stored for rendering. The order of extracted characters can differ from visual order, particularly with tables and multiple columns. A scanned page may contain no extractable text. An OCR route can propose text from the image but still needs checks, including independent validation of numeric fields.

Retain the document revision, page number and relevant source line with each field. Document content never chooses what external tool to invoke. Decisions about persistence and disclosure belong to the host. Keep rejected documents in a restricted review queue with reason codes.

```dot
"PDF page" -> "text extraction"
"text extraction" -> "review" [label="empty"]
"text extraction" -> "unique fields"
"unique fields" -> "check arithmetic"
"check arithmetic" -> "draft" [label="match"]
"check arithmetic" -> "review" [label="conflict"]
```

## Worked example

Generate an actual four-page PDF in memory. The first page reports three items at seven credits each. The second page has an inconsistent total. The third repeats a quantity. The fourth is blank. Run the same pipeline over every page and assert that only one draft survives.

## Implementation

Install the required packages in a virtual environment with `python -m pip install reportlab==5.2.0 pypdf==7.1.1`.

Save as `capstone-documents.py` and run `python capstone-documents.py` with Python 3.11 or newer.

```python
# dependency reportlab==5.2.0 pypdf==7.1.1
import re
from io import BytesIO
from reportlab.pdfgen.canvas import Canvas
from pypdf import PdfReader

def make_pdf():
    stream = BytesIO()
    canvas = Canvas(stream)
    for lines in [
        ["id A1","qty 3","unit 7","total 21"],
        ["id A2","qty 3","unit 7","total 20"],
        ["id A3","qty 3","qty 4","unit 7","total 28"], []
    ]:
        for i, line in enumerate(lines):
            canvas.drawString(72, 750-20*i, line)
        canvas.showPage()
    canvas.save()
    stream.seek(0)
    return stream

def process(page, number):
    text = page.extract_text() or ""
    if not text.strip():
        return "no text", None
    fields = {}
    for line in text.strip().splitlines():
        match = re.fullmatch(r"(id|qty|unit|total) ([A-Z0-9]+)", line.strip())
        if not match or match[1] in fields:
            return "ambiguous", None
        fields[match[1]] = match[2]
    if set(fields) != {"id","qty","unit","total"}:
        return "missing", None
    if not re.fullmatch(r"A[0-9]{1,5}", fields["id"]):
        return "identifier", None
    nums = [fields[k] for k in ("qty","unit","total")]
    if any(not re.fullmatch(r"[1-9][0-9]{0,6}", v) for v in nums):
        return "numeric", None
    qty, unit, total = map(int, nums)
    if qty * unit != total:
        return "arithmetic", None
    return "draft", (number, fields["id"], qty, unit, total)

reader = PdfReader(make_pdf())
results = [process(p,i) for i,p in enumerate(reader.pages, 1)]
assert [s for s,_ in results] == ["draft","arithmetic","ambiguous","no text"]
assert results[0][1] == (1,"A1",3,7,21)
for item in results:
    print(item)
```

```text
('draft', (1, 'A1', 3, 7, 21))
('arithmetic', None)
('ambiguous', None)
('no text', None)
```

## Reading the result

The arithmetic check rejects A2 even though each individual field parses correctly. A3 shows why keeping only the last occurrence of a key is unsafe. Its final quantity would make the arithmetic appear consistent. The blank page triggers review without fabricating zeros.

This controlled PDF uses a simple line format and whole credits. Production ingestion needs resource limits around parsing, duplicate document detection and explicit handling for tables, unusual fonts and mixed units. If the coordinator processes pages concurrently, merge by document and page identity. A multi-page request needs an additional document-level completeness rule.

## Interview questions

### What if two wrong fields happen to agree arithmetically?

Cross-check against an independent catalogue or use human review for high-impact requests. Internal consistency alone cannot establish accuracy.

### How would you evaluate an OCR extension?

Compare field-level exact matches, accepted-record precision, review volume and missed discrepancies on independently labeled scans.

### Why keep the original page locator?

It lets a reviewer investigate the actual field quickly and identify which extraction step caused the discrepancy.

## Revision

Extract into evidence-bearing drafts, verify both field structure and cross-field arithmetic, and keep uncertain pages available for review.
