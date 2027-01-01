{"id": "rag-clean", "p": "ai", "g": "Generative AI", "title": "Cleaning", "level": "Intermediate", "tags": ["Remove retrieval noise without breaking quotations", "RAG"], "prerequisites": "Document loading, Unicode and source attribution", "related": ["rag-loading", "gen-cleaning", "prompt-context"], "sources": {"Python · Unicode database": "https://docs.python.org/3/library/unicodedata.html", "LangChain · Document loader integrations": "https://docs.langchain.com/oss/python/integrations/document_loaders", "Anthropic · Contextual retrieval": "https://www.anthropic.com/news/contextual-retrieval"}, "date": "2027-01-01", "module": "RAG"}

## Remove retrieval noise without breaking quotations

A handbook repeats its title above every page. A search for handbook can therefore retrieve many passages that contain the phrase only as a header. Removing repeated boilerplate may improve ranking. A footer, however, might contain an effective date that changes the meaning of a rule. Cleaning is an editorial transformation that needs an audit trail.

## Keep the source separate from the search view

Retain the original document under its access policy. Create a derived search view and map each retained unit to a source position. The search view can normalize whitespace, repair selected line breaks and apply canonical Unicode normalization. When showing evidence, follow the mapping back to the stored source. A normalized string can differ in length from the original, so its offsets are not interchangeable with source offsets.

Choose transformations by content type. Prose often tolerates collapsed spaces. Indentation can change Python execution, and aligned columns can connect a number with the wrong heading if flattened carelessly. A hyphen at the end of a line may mark wrapping or belong to a compound word. A blanket deletion rule will sometimes change meaning.

## Identify boilerplate with evidence

Use page position and repeated structure as signals. A repeated phrase in a page body may be an important warning. Reusing the same heading across sections may be helpful context for each chunk. Preserve section labels as metadata or prefix derived passages with the relevant heading. Compare retrieval before and after cleanup on questions that depend on exceptions.

```dot
"Original page lines" -> "Recognize header"
"Recognize header" -> "Normalize prose"
"Recognize header" -> "Preserve code"
"Normalize prose" -> "Search records"
"Preserve code" -> "Search records"
"Search records" -> "Original line references"
```

## Worked example

Use two pages with a known header, a visually identical phrase inside the body, a decomposed accented character and an indented code line. Exclude the header only when it is the first physical line. Store page number and original line number on every search record so a hit can be expanded into an exact quote.

## Implementation

Save as `rag-clean.py` and run `python rag-clean.py` with Python 3.11 or newer.

```python
from unicodedata import normalize

pages = {1: ["Course guide", "  Cafe\u0301   hours  ", "Course guide"],
         2: ["Course guide", "    return x + 1", "Valid from Friday"]}
code_lines = {(2, 2)}

def clean(pages):
    result = []
    for page, lines in sorted(pages.items()):
        for number, original in enumerate(lines, 1):
            key = (page, number)
            if number == 1 and original.strip() == "Course guide":
                continue
            if key in code_lines:
                text = original
            else:
                text = " ".join(normalize("NFC", original).split())
            if text.strip():
                result.append((key, text))
    return result

def quote(key):
    page, line = key
    return pages[page][line-1]

records = clean(pages)
for key, text in records:
    print(key, ascii(text))
assert records[0][1] == "Caf\u00e9 hours"
assert quote(records[0][0]) != records[0][1]
assert records[1] == ((1, 3), "Course guide")
assert records[2][1].startswith("    ")
assert quote((2, 3)) == "Valid from Friday"
```

```text
(1, 2) 'Caf\xe9 hours'
(1, 3) 'Course guide'
(2, 2) '    return x + 1'
(2, 3) 'Valid from Friday'
```

## Reading the result

The search representation of the accented word uses a single composed character. The original contains a separate combining mark and extra whitespace. The body occurrence of the heading survives because its position is different. The code line retains four spaces. The effective date is available for a question about when the rule begins.

Line-level provenance is enough to display a full line. It cannot map every character in the cleaned text to an exact original substring. For precise highlighting, store a transformation map or use a verified source-span alignment step. Include the document revision so a later edit cannot silently shift a citation.

## Detect harmful cleanup

Track dropped line counts by document type and compare a sample of raw and derived records. Test numeric ranges, negative signs, tables, code and multilingual text. Rebuild dependent embeddings after changing search text. If a cleaning policy reduces storage but removes a policy exception, the retrieval loss outweighs the saving.

## Interview questions

### Why avoid lowercasing all source text?

Case can distinguish codes, variable names and units. A case-insensitive search field can coexist with an exact source field and identifier index.

### Can repeated paragraphs simply be deduplicated?

The same wording can apply to different sections or audiences. Group duplicate text where useful while retaining the source associations and applicable permissions.

### How do you undo a bad normalization rule?

Version the transformation and retain the permitted raw source. Recompute the derived view and index into a new generation, then validate source references before switching.

## Revision

Clean for a specific retrieval problem, preserve evidence and test every transformation against content whose meaning depends on formatting.
