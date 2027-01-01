{"id": "project-multimodal", "p": "ai", "g": "Generative AI", "title": "Multimodal documents", "level": "Advanced", "tags": ["Answer chart questions by combining a caption and image", "Projects"], "prerequisites": "Image coordinates, document layout and evidence retrieval", "related": ["rag-multimodal", "llm-multimodal", "project-pdf"], "sources": {"Pillow · Image module": "https://pillow.readthedocs.io/en/stable/reference/Image.html", "Chen et al. · MuRAG": "https://arxiv.org/abs/2210.02928", "pypdf · Extract text from a PDF": "https://pypdf.readthedocs.io/en/stable/user/extract-text.html"}, "date": "2027-01-01", "module": "Projects"}

## Answer chart questions by combining a caption and image

A report says “Each grid step represents five completed lessons”. A chart shows two colored bars and a separate legend names their subjects. Text alone supplies the scale but omits the heights. A crop containing just the bars loses the units. The answer requires linking several pieces of evidence on the same page.

Multimodal document processing keeps the text, the pixels and their spatial relationships. A page parser might return a figure identifier, a bounding box, nearby captions and a table of recognized labels. Index those regions with stable page coordinates. When retrieval finds a caption, fetch the matching chart and its legend together so a generator has enough context.

## Make coordinate units explicit

Pillow images use an origin at the upper left. A taller bar begins at a smaller vertical coordinate. A drawing API may include both ends of a rectangle while a crop typically excludes its right and lower boundaries. A one-pixel mistake can change a rounded answer. Use a known baseline just below the final filled pixel and compute the height as the baseline minus the top row.

For a linear axis that begins at zero, a scale of five lessons every ten pixels gives half a lesson per pixel. A chart with a truncated axis needs an offset. A logarithmic plot needs an entirely different mapping. Reading a caption without checking the axis can give a precise but wrong number.

```dot
"Page and region ID" -> "Caption scale"
"Page and region ID" -> "Chart pixels"
"Chart pixels" -> "Locate bar tops"
"Caption scale" -> "Calibrate heights"
"Locate bar tops" -> "Calibrate heights"
"Calibrate heights" -> "Answer with regions"
```

## Worked example

Create a PNG in memory, decode it and read the center column of each bar. The chart and caption are linked by the figure ID. The caption contains units, while the legend maps subjects to columns and colors. Require an unbroken sequence of colored pixels that reaches the baseline. A damaged chart should request review before producing a number.

## Implementation

Install the required packages in a virtual environment with `python -m pip install pillow==13.0.0`.

Save as `project-multimodal.py` and run `python project-multimodal.py` with Python 3.11 or newer.

```python
# dependency pillow==13.0.0
from io import BytesIO
from fractions import Fraction
import re
from PIL import Image, ImageDraw

page = "week-3/p2"
figure = page + "/fig1"
captions = {figure: "5 lessons per 10 pixels"}
legend = {"graphs": (25, (25, 90, 180)), "trees": (75, (20, 150, 90))}
baseline = 90

def render():
    image = Image.new("RGB", (100, 100), "white")
    pen = ImageDraw.Draw(image)
    for name, height in [("graphs", 60), ("trees", 40)]:
        x, color = legend[name]
        pen.rectangle((x-10, baseline-height, x+10, baseline-1), fill=color)
    raw = BytesIO()
    image.save(raw, format="PNG")
    raw.seek(0)
    with Image.open(raw) as decoded:
        return decoded.convert("RGB")

def read(image, fig, name):
    scale = re.fullmatch(r"(\d+) lessons per (\d+) pixels", captions.get(fig, ""))
    if not scale or int(scale[2]) == 0:
        raise ValueError("missing scale")
    x, color = legend[name]
    ys = [y for y in range(baseline) if image.getpixel((x, y)) == color]
    if not ys or ys != list(range(ys[0], baseline)):
        raise ValueError("review chart")
    value = Fraction(baseline - ys[0]) * Fraction(int(scale[1]), int(scale[2]))
    return value, (x, ys[0], x+1, baseline)

image = render()
a, region_a = read(image, figure, "graphs")
b, region_b = read(image, figure, "trees")
print(figure, a, region_a)
print(figure, b, region_b)
print("difference", a-b, "lessons")
assert a-b == 10
image.putpixel((25, 50), (255, 255, 255))
try:
    read(image, figure, "graphs")
except ValueError as error:
    print(error)
```

```text
week-3/p2/fig1 30 (25, 30, 26, 90)
week-3/p2/fig1 20 (75, 50, 76, 90)
difference 10 lessons
review chart
```

## Reading the result

Graph lessons occupy rows 30 through 89. That is 60 pixels, giving 30 lessons. Tree lessons occupy 40 pixels, giving 20. The answer is ten additional graph lessons. The returned regions specify the narrow strips actually measured. The complete evidence should also include the caption and legend.

The blank pixel splits the first strip into two intervals. Using only the first colored pixel would still produce 30. Requiring continuity detects a violation of the synthetic drawing contract. Real charts may have grid lines crossing a bar, shadows, compression noise and antialiased edges. In that setting estimate agreement across multiple columns and report uncertainty.

## Connect to a document assistant

Use OCR or a vision model to propose labels, axes and region coordinates. Check the identified scale against tick distances and use the underlying data table when one exists. Ask a generator to explain verified values while keeping arithmetic in deterministic code. Evaluate label alignment, numeric error and citation location separately. A good numeric result attached to the wrong subject is still a wrong answer.

## Interview questions

### Why retain the original rendering dimensions?

Regions extracted at one resolution must be transformed before they can be highlighted on another rendering. Different crops can also shift the origin.

### Can a missing bar be treated as zero?

It could represent missing data, an occlusion or a legend mismatch. Require explicit evidence before returning zero.

### How can you test whether a model actually uses the image?

Hold the caption constant while swapping the bar heights. Then hold the pixels constant and vary the scale. Both manipulations should change the result predictably.

## Revision

Link text and image regions by stable identifiers. Verify the coordinate convention and axis mapping, compute with checked values and show the exact evidence behind the answer.
