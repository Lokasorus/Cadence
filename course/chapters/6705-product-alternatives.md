{"id": "product-alternatives", "p": "product", "g": "Product management", "module": "Product discovery and prioritization", "title": "Competitor analysis and alternatives", "level": "Beginner", "tags": ["Compare recovery strategies on the same interrupted lesson", "Product discovery and prioritization"], "prerequisites": "Continuation and review jobs", "related": ["product-jobs", "product-problem"], "sources": {"Add bookmarks, notes & highlights in an ebook - Android phone & tablet - Googl": "https://support.google.com/googleplay/answer/3165868?hl=en", "Page thumbnails and bookmarks in PDFs, Adobe Acrobat | Adobe Acrobat": "https://helpx.adobe.com/acrobat/using/page-thumbnails-bookmarks-pdfs.html", "Viewing PDFs and viewing preferences, Adobe Acrobat | Adobe Acrobat": "https://helpx.adobe.com/acrobat/using/viewing-pdfs-viewing-preferences.html", "Using moderated usability testing - Service Manual - GOV.UK": "https://www.gov.uk/service-manual/user-research/using-moderated-usability-testing"}, "date": "2027-01-01"}

## Compare recovery strategies on the same interrupted lesson

A feature request mentions bookmarks in reading apps. Copying the visible control would skip the more useful comparison. What information does each approach preserve, when does the learner choose it and what happens if the underlying content changes? A competitor review can identify mechanisms to test without establishing that any one of them solves the Cadence problem.

Google Play Books documents bookmarks and search in ebooks with flowing text. Adobe Acrobat documents bookmarks that point to destinations and a preference for restoring the last viewed page when reopening within a work session. These references describe available behavior. They do not establish comparative speed, adoption or reliability. This exercise uses fictional Cadence examples to evaluate possible designs.

## Create a comparison sheet

Use the same interruption for every candidate. The learner stops at a section called Duplicate orders. The next visit may follow a font resize, a chapter revision or a decision to review the introduction. Capture whether the approach uses an explicit learner action, whether it depends on stable layout and whether the person can choose another destination.

- **Outline and search.** No saved location is needed. The learner must recognize a heading or remember a keyword. This is the low-cost baseline.
- **Manual bookmark.** A deliberate marker can capture an intended destination accurately. An unexpected interruption may happen before the learner creates one.
- **Automatic offset.** Returning to a screen coordinate requires little effort. Wrapping text or changing device width can move the intended paragraph.
- **Optional section suggestion.** A validated local section key survives many layout changes. Missing or revised content requires a visible fallback and a normal way to decline.

The diagram follows the final candidate. It keeps the learner in control even when saved information appears valid.

```dot
"Saved location" -> "Check revision and key" [label="reopen"]
"Check revision and key" -> "Offer title" [label="valid"]
"Check revision and key" -> "Outline" [label="stale"]
"Offer title" -> "Outline" [label="review instead"]
```

## Worked example

Suppose the introduction used to occupy 300 pixels, followed by 400 pixels on joins. Duplicate orders began at position 700. The stored offset is 720. After font enlargement the first two sections occupy 420 and 560 pixels. Position 720 now lands in joins. The section key still resolves to the correct section beginning at 980.

Now remove that section during revision. A stale key cannot safely identify a substitute. The model below sends the learner to the outline. It compares logical destinations only. It does not measure the performance of any commercial reader.

## Implementation

Save as `demo.py`. Run `python demo.py` with Python 3.12.

```python
def at_offset(layout,offset):
    for key,height in layout:
        if offset<height:
            return key
        offset -= height
    return "outline"

def offer(layout,key,saved_version,current_version,wants_continue):
    if not wants_continue or saved_version!=current_version:
        return "outline"
    return key if key in dict(layout) else "outline"

normal = [("intro",300),("joins",400),("duplicates",500)]
large = [("intro",420),("joins",560),("duplicates",700)]
for layout in [normal,large]:
    print(at_offset(layout,720),offer(layout,"duplicates",1,1,True))
assert at_offset(large,720)=="joins"
assert offer(large,"duplicates",1,1,True)=="duplicates"
assert offer(large[:-1],"duplicates",1,1,True)=="outline"
assert offer(large,"duplicates",1,2,True)=="outline"
assert offer(normal,"duplicates",1,1,False)=="outline"
```

```text
duplicates duplicates
joins duplicates
```

## Reading the result

Delete the standalone script after the exercise. The comparison favors testing a named destination and a manual alternative. A stable key cannot guarantee that the learner remembers what the heading means. A title preview can help recognition but may reveal private subject matter on a shared screen. Limit its display to the opened chapter.

Repeat the tasks with keyboard navigation, larger fonts and deliberate review. Record destination accuracy, time, reversals and missed study opportunities before choosing an implementation.

## Interview questions

### Why include a no-change baseline?

A better heading or outline could resolve the problem without retaining additional state. Compare the proposed feature against a realistic existing workflow.

### Does a documented competitor feature establish demand?

It establishes that the mechanism exists. Test whether the same task and constraints appear among the intended learners before predicting value.

### What if renamed headings retain their identifiers?

Technical resolution can succeed while meaning changes. Define a content revision policy and require a reviewed mapping or a manual fallback for incompatible edits.

## Revision

Compare mechanisms under identical tasks. Separate documented capabilities from observed results. Test resize, revision, refusal and the existing workflow.
