{"id": "llm-multimodal", "p": "ai", "g": "Generative AI", "title": "Multimodal models", "level": "Advanced", "tags": ["Align visual and textual evidence in a shared space", "LLMs"], "prerequisites": "Cosine similarity, softmax and encoder representations", "related": ["cosine", "gen-encoder-decoder", "gen-crossentropy"], "sources": {"Radford et al. · CLIP and natural language supervision": "https://arxiv.org/abs/2103.00020", "Liu et al. · Visual instruction tuning": "https://arxiv.org/abs/2304.08485"}, "date": "2027-01-01", "module": "LLMs"}

## Align visual and textual evidence in a shared space

A student points at a diagram in a textbook and asks which plot shows a decline. A text model receiving only the page title cannot inspect the slope. A multimodal system must turn the image into useful features, associate them with the language input and produce an answer supported by the right region.

## Two architectures answer different questions

In a dual encoder, an image tower and a text tower independently produce vectors in a shared space. Compare the vectors to rank images for a query or captions for an image. Both sides can be indexed in advance. A contrastive objective rewards matched image-text pairs relative to other candidates in a batch. Related but unmatched examples can become false negatives.

A generative vision-language model can instead map visual features into a language model through a learned projection or cross-attention. A vision encoder often represents patches separately, retaining more spatial information than one pooled vector. A language decoder combines those features with a question and generates tokens. Selecting a matching caption and generating a detailed explanation require different evaluation.

```math
S_{ij}=\frac{u_i^\top v_j}{\tau},\qquad
L=\frac{\operatorname{CE}(S,I)+\operatorname{CE}(S^\top,I)}{2}
```

Here u and v are normalized image and text features. I represents the diagonal pairing, with row i targeting column i. A positive temperature controls score concentration. The two directions test image-to-text and text-to-image discrimination.

```dot
"Plot pixels" -> "Visual features"
"Caption words" -> "Text features"
"Visual features" -> "Similarity matrix"
"Text features" -> "Similarity matrix"
"Similarity matrix" -> "Rank captions"
"Similarity matrix" -> "Rank plots"
```

## Worked example

Create two five-by-five binary plots, one rising and one falling when read from left to right. Use horizontal and vertical coordinates to measure the sign of their covariance. Encode the words rising and falling as two directions. The handcrafted features make the alignment test inspectable. They cannot recognize arbitrary charts or read text in an image.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `llm-multimodal.py` and run `python llm-multimodal.py` with Python 3.11 or newer.

```python
import numpy as np

def visual(image):
    row, col = np.nonzero(image)
    if len(row) < 2:
        raise ValueError("insufficient points")
    height = image.shape[0] - 1 - row
    slope_signal = np.mean((col-col.mean()) * (height-height.mean()))
    v = np.array([slope_signal, 1.])
    return v / np.linalg.norm(v)

def loss(scores):
    return np.mean(np.logaddexp.reduce(scores, axis=1) - scores.diagonal())

plots = [np.fliplr(np.eye(5)), np.eye(5)]
images = np.stack([visual(p) for p in plots])
captions = ["rising", "falling"]
words = np.array([[1., 0.], [-1., 0.]])
scores = images @ words.T / .5
paired = (loss(scores) + loss(scores.T)) / 2
print(scores.round(3).tolist())
print([captions[i] for i in scores.argmax(axis=1)])
print("paired loss", round(float(paired), 4))
assert scores.argmax(axis=0).tolist() == [0, 1]
assert paired < loss(scores[:, ::-1])
assert np.allclose(visual(np.fliplr(plots[0])), images[1])
```

```text
[[1.789, -1.789], [-1.789, 1.789]]
['rising', 'falling']
paired loss 0.0276
```

## Reading the result

Array row numbers increase downward. Subtracting the row from the final row index restores the usual upward chart direction. The resulting covariance is positive two or negative two. Normalization yields a first coordinate of plus or minus two divided by the square root of five. Dividing by temperature one half gives logits near plus or minus 1.789.

The synthetic towers already share an axis by construction. The loss checks pairing and measures discrimination without training either tower. Real contrastive models learn alignment from many paired examples. A batch of N pairs has N squared similarity entries. A tiny batch with trivial negatives is a poor estimate of retrieval quality.

## Evaluate visual grounding

Keep the question fixed while swapping plots, removing labels or changing a single numerical point. A model that keeps its original answer may be relying on language priors. Include blurry inputs and cases that require abstention. Preserve resolution where small labels matter, crop relevant regions carefully and record the source page and coordinates for verification.

## Interview questions

### Why can a pooled vector fail on a chart?

It may preserve the topic but discard the location or exact value of a mark. Detailed reading can require patch-level features, text extraction or a structured table.

### What happens if two captions are both correct?

A diagonal-only objective can penalize a legitimate alternative. Group valid positives or adapt the loss and evaluation labels to the many-to-many relationship.

### Does high image-text similarity establish a generated claim?

Similarity ranks related content. A numerical claim still needs direct evidence, such as an identified axis label and data point. Verify values separately.

## Revision

Identify the modality encoders, the alignment mechanism and the task. Test whether changing the visual evidence changes the answer appropriately.
