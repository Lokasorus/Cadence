{"id": "rag-citations", "p": "ai", "g": "Generative AI", "title": "Citations", "level": "Intermediate", "tags": ["Make a citation point to the evidence for one specific claim", "RAG"], "prerequisites": "Claim support, source offsets and corpus versions", "related": ["rag-answer", "rag-clean", "rag-context"], "sources": {"Gao et al. · Enabling large language models to generate text with citations": "https://arxiv.org/abs/2305.14627", "Lin et al. · TruthfulQA": "https://arxiv.org/abs/2109.07958"}, "date": "2027-01-01", "module": "RAG"}

## Make a citation point to the evidence for one specific claim

A paragraph says the report is due Friday and carries a ten-point penalty. A source link at the end leads to a notice that mentions only the deadline. The link works, but a reader could reasonably assume that both statements were verified. Citations should make it possible to determine exactly which evidence supports each claim.

## Separate identity, location and support

Source identity answers which document and version were used. Location answers where a reader can inspect the evidence, such as page, section, timestamp or character range. Support asks whether the selected text establishes the claim. A citation can satisfy the first two checks yet fail the third. An earlier document revision can say something different at the same offset.

Allocate short local labels to retrieved evidence during request construction. Keep the map to source IDs and coordinates in the application. Let the generator select from those labels. Resolve them against the request map, then apply current access controls when opening the underlying source. A fabricated label should never become a guessed URL.

## Measure two directions of quality

Citation precision asks what fraction of supplied claim-reference links actually support their associated claims. Citation coverage asks what fraction of claims requiring evidence have adequate support. Define the unit before scoring. One claim with two citations contributes two links to the first measure and at most one covered claim to the second.

```dot
"Claim and local label" -> "Request source map"
"Request source map" -> "Revision and span"
"Revision and span" -> "Resolve exact quote"
"Resolve exact quote" -> "Verify claim support"
"Verify claim support" -> "Display linked claim"
```

## Worked example

Use two source sentences in a single versioned document. Build references with half-open character ranges. Score four claims, including an uncited claim and one with both a correct and an unrelated citation. Exact equality between the quoted sentence and the claim is a strict support rule for this extractive task.

## Implementation

Save as `rag-citations.py` and run `python rag-citations.py` with Python 3.11 or newer.

```python
source = {"notice@3": "Upload by Friday. Submit one PDF."}
refs = {"R1": ("notice@3", 0, 17), "R2": ("notice@3", 18, 33)}
claims = [("Upload by Friday.", ["R1", "R2"]),
          ("Submit one PDF.", ["R2"]),
          ("Late work costs ten points.", ["R7"]),
          ("Use the lab computer.", [])]

def quote(label, catalog):
    if label not in refs:
        return None
    key, start, end = refs[label]
    text = catalog.get(key)
    if text is None or not 0 <= start < end <= len(text):
        return None
    return text[start:end]

def audit(claims):
    links = valid = covered = 0
    for sentence, labels in claims:
        checks = [quote(label, source) == sentence for label in set(labels)]
        links += len(checks)
        valid += sum(checks)
        covered += any(checks)
    return (valid / links if links else None,
            covered / len(claims) if claims else None)

print(quote("R1", source), quote("R2", source))
print(audit(claims))
assert audit(claims) == (.5, .5)
assert quote("R1", {"notice@4": source["notice@3"]}) is None
assert audit([("Upload by Friday.", [])]) == (None, 0)
```

```text
Upload by Friday. Submit one PDF.
(0.5, 0.5)
```

## Reading the result

Two of the four distinct claim-reference links are supported. Two of the four claims have at least one supporting link. The equal numerical scores are coincidental. Removing the unrelated R2 citation from the first claim improves precision while leaving coverage unchanged. An uncited claim affects coverage even though it contributes no link to the precision denominator.

Source coordinates refer to Python string positions in the preserved text. A mobile reader might use UTF-16 code units or page locations. Convert offsets explicitly if the source includes characters represented differently across runtimes. Store the coordinate convention and verify the displayed quotation after conversion.

## Extend beyond exact quotation

An extracted sentence may mention a pronoun whose antecedent lies in the preceding line. A paraphrase can be valid without string equality. Use surrounding context, independent entailment review or human judgments for such cases. For a multi-step claim, record the complete set of necessary sources and evaluate whether the set supports the conclusion jointly.

## Interview questions

### Why avoid letting a model invent reference links?

Even plausible document names and addresses may be nonexistent or out of scope. Restrict references to the request's verified evidence map and resolve them in the application.

### What if the source changes after the answer?

Identify the cited revision. If it is unavailable or access was revoked, mark the citation unavailable rather than silently showing the current text as the historical evidence.

### Can a citation be faithful but obsolete?

Yes. A retired policy can be quoted accurately. Validate effective dates and authority separately from the relationship between passage and claim.

## Revision

Bind every citation to a permitted revision and span. Audit both the support of supplied links and the coverage of claims that need evidence.
