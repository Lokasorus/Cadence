{"id": "gen-word2vec", "p": "ai", "g": "Generative AI", "title": "Word2Vec", "level": "Intermediate", "tags": ["Learn a word vector by predicting nearby words", "NLP"], "prerequisites": "Embeddings, sigmoid and gradient descent", "related": ["gen-embeddings", "gen-descent", "gen-crossentropy"], "sources": {"Mikolov et al. · Efficient Estimation of Word Representations": "https://arxiv.org/abs/1301.3781", "Mikolov et al. · Distributed Representations of Words and Phrases": "https://arxiv.org/abs/1310.4546"}, "date": "2027-01-01", "module": "NLP"}

## Learn a word vector by predicting nearby words

In the sentence trains stop at stations, stop appears near trains and at. Move a window through many sentences and a word collects a pattern of neighbors. Two words with similar neighbors can learn similar vectors even if they seldom occur together. This distributional idea supplies training examples without requiring a human to label synonyms.

Word2Vec describes a family of efficient predictive models. Continuous bag of words (CBOW) combines surrounding representations to predict the middle word. Skip-gram reverses the direction. It pairs a center word with individual context words. With radius one, a three-word sentence yields four directed pairs, since each endpoint has only one neighbor. Windows should respect the chosen sentence boundaries.

## A local binary learning objective

Give word i an input vector u and context j an output vector v. For an observed pair, increase their dot product. For sampled noise contexts, decrease it. The sigmoid maps a score into the model's binary discrimination probability. Skip-gram with negative sampling minimizes the following loss per positive pair and its k noise samples.

```math
L=-\log\sigma(u_i^\top v_j)-\sum_{r=1}^{k}\log\sigma(-u_i^\top v_{n_r})
```

For binary label y and score s, the derivative with respect to s is sigmoid(s) minus y. At zero, a positive example contributes minus one half and a negative contributes plus one half. Only the selected rows need to participate. The resulting sigmoid is about observed versus noise pairs. It does not sum to one over the vocabulary.

```dot
"cold tea cools" -> "Center tea"
"Center tea" -> "cold and cools (+)"
"Noise sampler" -> "train (-)"
"cold and cools (+)" -> "Update dot products"
"train (-)" -> "Update dot products"
```

## Worked example

Fix the center tea. Its two observed neighbors are cold and cools. Use train as a controlled negative for both pairs so every update is visible. Initialize all output vectors at zero and tea at (1,0.5). The first update changes the output vectors. The center cannot move yet because each derivative reaching it is multiplied by a zero output vector.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-word2vec.py` and run `python gen-word2vec.py` with Python 3.11 or newer.

```python
import numpy as np

words = ["cold", "tea", "cools", "train"]
sentence = [0, 1, 2]
pairs = [(a, b) for i, a in enumerate(sentence)
         for j, b in enumerate(sentence) if abs(i-j) == 1]
examples = [(j, label) for i, b in pairs if i == 1
            for j, label in [(b, 1), (3, 0)]]
rows, y = np.array(examples).T
u = np.array([1., .5])
v = np.zeros((4, 2))

def loss():
    scores = v[rows] @ u
    return np.logaddexp(0, (1 - 2*y) * scores).sum()

before = loss()
for step in range(30):
    used = v[rows]
    residual = 1 / (1 + np.exp(-(used @ u))) - y
    du = residual @ used
    np.add.at(v, rows, -.1 * residual[:, None] * u)
    u -= .1 * du
    if step == 0:
        assert np.allclose(u, [1., .5])
print(round(float(before), 3), round(float(loss()), 3))
for i in (0, 2, 3):
    print(words[i], round(float(v[i] @ u), 3))
assert loss() < before and v[3] @ u < 0 < v[0] @ u
```

```text
2.773 0.183
cold 2.701
cools 2.701
train -3.616
```

## Reading the result

The initial loss is four times log two. The two positive scores stay equal by symmetry. The negative row receives two contributions per step. Indexed accumulation with `np.add.at` preserves both, whereas a buffered update through repeated advanced indices can drop one. The saved input gradient uses the output rows from before the update.

## From this experiment to a corpus

Real training rotates the center and samples many negatives, commonly from counts raised to the three-quarter power and renormalized. Subsampling extremely frequent words changes which neighborhoods dominate learning. Scoring one pair costs roughly (k+1)d scalar products of components at width d. A full output softmax would score every word.

This experiment verifies the gradient direction. It cannot demonstrate broad semantic quality. Evaluate vectors on held-out neighbors or downstream tasks, including rare words. Antonyms such as hot and cold can appear in very similar contexts.

## Interview questions

### Why maintain two tables?

Center and context have separate optimization roles. The gradient of a score with respect to one row depends on its partner. Choose the input table or a combination for downstream use and evaluate that choice.

### Is every negative linguistically wrong?

A sampled context can be plausible or even observed elsewhere. The objective distinguishes corpus pairs from a noise distribution in aggregate. A single negative is weak evidence.

### What happens to a new word at inference?

A plain word-level model has no trained row for it. An unknown bucket loses identity. A subword model can compose features from smaller units if trained to do so.

## Revision

Specify the window, prediction direction, noise distribution and table used downstream. Distinguish binary discrimination from normalized next-word prediction.
