{"id": "gen-glove", "p": "ai", "g": "Generative AI", "title": "GloVe", "level": "Intermediate", "tags": ["Fit global co-occurrence counts with weighted regression", "NLP"], "prerequisites": "Dot products, logarithms and gradients", "related": ["gen-word2vec", "gen-matrices", "gen-loss"], "sources": {"Pennington, Socher and Manning · GloVe": "https://aclanthology.org/D14-1162/"}, "date": "2027-01-01", "module": "NLP"}

## Fit global co-occurrence counts with weighted regression

Consider two words, ice and steam. Looking at the frequency of water alone may tell us little about their difference. Solid may be relatively common near ice, gas near steam. GloVe uses statistics of contexts across the corpus to build vectors that can express differences like these.

For each center i, count occurrences of context j in a surrounding window and accumulate them in X. Contributions can decrease with distance. A row sum gives the observed context mass around i. Dividing by this sum gives an empirical conditional distribution. Comparing two such distributions by ratios can reduce the influence of contexts that are common around both centers.

## Why logs and two biases appear

For positive counts, approximate log X with a word-context dot product plus an offset for each side. Subtract the scores for two centers against the same context. Its context bias cancels, leaving a vector difference and a word-bias difference. Logarithms turn multiplicative ratios into these additive differences. Normalizing each row would introduce row-specific offsets, which the word biases can represent.

```math
J=\sum_{X_{ij}>0} f(X_{ij})(w_i^\top c_j+b_i+a_j-\log X_{ij})^2,\qquad
f(x)=\min(1,(x/x_{\max})^\alpha)
```

Very small counts are noisy. Very large counts could dominate a loss weighted in direct proportion to frequency. The capped power law gives a middle ground. Missing entries have no measured log count and are skipped. This choice leaves many unobserved pairs unconstrained.

```dot
"Window counts" -> "Positive cells"
"Positive cells" -> "Log count targets"
"Positive cells" -> "Reliability weights"
"Log count targets" -> "Weighted residuals"
"Reliability weights" -> "Weighted residuals"
```

## Worked example

Use synthetic rows for ice and steam, with columns solid, gas, water and frost. The first row sees solid sixteen times and gas once. The second reverses those counts. Both see water eight times. Their raw log-count difference for solid is log sixteen. A zero for steam and frost is unknown. The program learns two-dimensional factors by full-batch gradient descent.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `gen-glove.py` and run `python gen-glove.py` with Python 3.11 or newer.

```python
import numpy as np

X = np.array([[16., 1., 8., 3.], [1., 16., 8., 0.]])
i, j = np.nonzero(X)
counts = X[i, j]
target = np.log(counts)
weight = np.minimum(1., (counts / 8.) ** .75)
W = np.array([[.2, .1], [-.2, .1]])
C = np.zeros((4, 2))
b, a = np.zeros(2), np.zeros(4)

def scores():
    return W @ C.T + b[:, None] + a

for step in range(600):
    err = scores()[i, j] - target
    cost = weight @ (err ** 2)
    if step == 0:
        start = cost
    G = np.zeros_like(X)
    G[i, j] = 2 * weight * err
    dW, dC = G @ C, G.T @ W
    W -= .05 * dW
    C -= .05 * dC
    b -= .05 * G.sum(axis=1)
    a -= .05 * G.sum(axis=0)
print(round(float(start), 4), round(float(cost), 4))
delta = scores()[0] - scores()[1]
print([round(float(x), 2) for x in delta[:3]])
assert G[1, 3] == 0 and cost < start / 100
assert delta[0] > 2 and delta[1] < -2
```

```text
24.601 0.0
[2.77, -2.77, -0.0]
```

## Reading the result

The difference changes sign between solid and gas. Water has nearly equal scores. Row totals differ because frost occurs in one row, so equal raw counts here do not mean exactly equal conditional probabilities. The code fits log counts as specified. A prediction for the missing cell could move because its factors are shared even though its direct derivative stays zero.

## Scaling the fit

The dense derivative matrix makes the algebra visible. A real vocabulary of 100,000 would require ten billion cells. Store observed triples and update the corresponding rows instead. One pass then takes work proportional to observed entries times width plus optimizer overhead. Count construction and storage remain separate costs.

With a shared vocabulary on both axes, one can evaluate the sum of word and context vectors. Our rectangular example deliberately uses different labels on the axes, so adding the two tables would make no sense.

## Interview questions

### Why avoid fitting raw counts directly?

Squared errors on raw counts can be dominated by large absolute differences. A log target makes a fixed multiplicative change comparable across scales, while the weights control trust in each observation.

### How does this differ from skip-gram negative sampling?

GloVe explicitly aggregates observed counts and regresses their logarithms. Skip-gram can process individual windows and sampled noise pairs online. Both depend on the context definition.

### Is the learned coordinate system unique?

A shared orthogonal rotation of the two factor tables preserves their dot products. Evaluate relationships and downstream behavior instead of assigning a fixed interpretation to coordinate one.

## Revision

Build context counts, retain positive entries, weight log-count residuals and separate row effects from pair-specific affinity.
