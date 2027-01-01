{"id": "rag-multimodal", "p": "ai", "g": "Generative AI", "title": "Multimodal RAG", "level": "Advanced", "tags": ["Retrieve the right chart and verify a claim from its values", "RAG"], "prerequisites": "Multimodal representations, page extraction and citations", "related": ["llm-multimodal", "rag-loading", "rag-citations"], "sources": {"Chen et al. · MuRAG": "https://arxiv.org/abs/2210.02928", "Radford et al. · CLIP and natural language supervision": "https://arxiv.org/abs/2103.00020", "Liu et al. · Visual instruction tuning": "https://arxiv.org/abs/2304.08485"}, "date": "2027-01-01", "module": "RAG"}

## Retrieve the right chart and verify a claim from its values

A lab report says throughput improved in the second run, while the exact measurements appear only in a chart. A text retriever can find the paragraph but cannot calculate the improvement without reading the figure. Multimodal RAG treats text, images, tables and their relationships as retrievable evidence.

## Preserve the link between views

Store a page ID, figure ID and bounding region for each asset. Link any caption, optical character recognition output, extracted table and visual embedding back to that asset. A caption can help locate a figure without containing its numerical values. A table extracted from the wrong page can turn a correct calculation into a false claim.

A system can retrieve text and image candidates separately and fuse ranks, or use a model that embeds both into a shared space. In either design the answer stage must receive a representation containing the required detail. A low-resolution thumbnail may preserve a trend while losing tick labels. Choose a crop that includes axes, legend and units.

## Compute after checking units

For a relative change from baseline a to value b, use the difference divided by the original value. A change from 40 to 50 units is ten additional units and a 25 percent increase. A zero baseline does not define a finite relative change. Separate the measurement uncertainty from the precision of the arithmetic.

```math
\text{relative change}=\frac{b-a}{a}\times100\%
```

```dot
"Question about throughput" -> "Retrieve caption"
"Retrieve caption" -> "Resolve figure region"
"Figure pixels" -> "Measure bar heights"
"Resolve figure region" -> "Measure bar heights"
"Measure bar heights" -> "Apply axis scale"
"Apply axis scale" -> "Cite figure and values"
```

## Worked example

Represent a synthetic chart as a binary pixel array with two one-pixel-wide vertical bars. The caption identifies throughput and the metadata gives ten operations per second per filled pixel. A separate latency chart uses different units. Retrieve by caption, read actual pixels from the matched figure and produce a source-linked result.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `rag-multimodal.py` and run `python rag-multimodal.py` with Python 3.11 or newer.

```python
import numpy as np

def chart(a, b):
    pixels = np.zeros((6, 5), dtype=int)
    for col, height in [(1, a), (3, b)]:
        if not 0 <= height <= 6:
            raise ValueError("height outside plot")
        pixels[6-height:, col] = 1
    return pixels

assets = {
    "P2/F1": ("throughput by run", "ops/s", 10, chart(4, 5)),
    "P3/F2": ("latency by run", "ms", 2, chart(5, 3))}

def change(topic, unit):
    hits = [(key, row) for key, row in assets.items() if topic in row[0].split()]
    if len(hits) != 1:
        return None
    key, (_, actual, scale, pixels) = hits[0]
    if actual != unit:
        raise ValueError("wrong axis")
    a, b = [int(pixels[:, col].sum()) * scale for col in (1, 3)]
    return key, a, b, None if a == 0 else round(100*(b-a)/a, 2)

print(change("throughput", "ops/s"))
print(change("latency", "ms"))
assert change("throughput", "ops/s") == ("P2/F1", 40, 50, 25.)
assert change("energy", "J") is None
assets["P2/F1"] = ("throughput by run", "ops/s", 10, chart(0, 5))
assert change("throughput", "ops/s")[-1] is None
```

```text
('P2/F1', 40, 50, 25.0)
('P3/F2', 10, 6, -40.0)
```

## Reading the result

The correct figure produces 40 and 50 operations per second. The latency figure falls from ten to six milliseconds. A shared phrase such as by run is insufficient to select either one. Changing only the pixels changes the computed result even when the caption stays constant. This is a useful check that the visual channel affects the answer.

The pixel reader assumes a known zero baseline, no grid lines, no gaps inside bars and a linear scale. It is a controlled visual measurement exercise. Real charts can use truncated axes, stacked bars, log scales and uncertain OCR. Reject an unreadable axis or seek the underlying data instead of inventing exact values from a thumbnail.

## Evaluate each modality

Measure figure retrieval at k separately from numeric extraction accuracy. Test swaps of captions and figures, rotated pages, cropped legends and missing data. For a generated answer, verify page, figure, units, direction and calculation. A correct percentage attached to the wrong figure is still an attribution failure.

## Interview questions

### Why keep a visual embedding if a caption exists?

The caption may omit layout, relative position or a visual feature that distinguishes related figures. A visual index can retrieve patterns absent from the text.

### What if OCR and the source chart disagree?

Inspect the original crop and axis metadata. Preserve the uncertainty or request review. Avoid silently treating an extracted value as authoritative.

### Why avoid comparing a text cosine score directly with an image score?

Different encoders can have different score distributions. Use a validated shared representation, calibrated scoring or rank fusion, then test cross-modal recall.

## Revision

Connect captions, pixels and extracted data by source identity. Retrieve the relevant region, check units and cite the values behind the conclusion.
