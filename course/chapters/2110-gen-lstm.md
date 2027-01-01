{"id": "gen-lstm", "p": "ai", "g": "Generative AI", "title": "LSTM", "level": "Intermediate", "tags": ["Separate what a sequence remembers from what it exposes", "NLP"], "prerequisites": "RNN states, sigmoid, tanh and derivatives", "related": ["gen-rnn", "gen-gradients", "gen-activations"], "sources": {"PyTorch · LSTM": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.LSTM.html", "PyTorch · RNN": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.RNN.html"}, "date": "2027-01-01", "module": "NLP"}

## Separate what a sequence remembers from what it exposes

Imagine reading The keys beside the notebook on the desk ... and trying to choose between is and are. The most recent noun is singular but the subject is plural. A recurrent system needs a way to preserve an earlier feature while processing new words. Long short-term memory (LSTM) adds a cell state and learned gates that regulate how it changes.

## Four computations at one step

Each gate reads the current input and previous hidden output through its own affine map. The forget gate f scales the old cell. The input gate i scales a signed candidate g computed with tanh. The output gate o controls how much of the transformed cell becomes visible. Sigmoids keep the three gates between zero and one, independently for each coordinate. The symbol for elementwise multiplication is a circled dot.

```math
c_t=f_t\odot c_{t-1}+i_t\odot g_t,\qquad h_t=o_t\odot\tanh(c_t)
```

The forget and input gates need not sum to one. A coordinate can retain old evidence and add more. Its cell value can exceed one even though the exposed hidden coordinate stays bounded in the ordinary unprojected layer. A small output gate can conceal information for this step without erasing the cell.

## What reaches the distant past

Along the direct cell-to-cell path the derivative at a step is f, holding the gates fixed. A chain of gates near one can preserve a useful signal. A gate of 0.9 repeated 50 times leaves about 0.005 of the direct signal. Other gradient paths run through the hidden outputs and gate computations. A gate improves control over retention without guaranteeing unlimited recall.

```dot
"Old cell 2" -> "Retain 1.5" [label="f = .75"]
"Candidate .4" -> "Write .2" [label="i = .5"]
"Retain 1.5" -> "New cell 1.7"
"Write .2" -> "New cell 1.7"
"New cell 1.7" -> "Visible output" [label="tanh then scale"]
```

## Worked example

Set the old cell to two, the forget gate to 0.75, input gate to 0.5 and candidate to 0.4. The new cell is 1.7. Try two output gates while keeping the other quantities fixed. Use inverse activations to choose biases that produce exact gate settings. PyTorch packs input, forget, candidate and output in that order.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-lstm.py` and run `python gen-lstm.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

cell = nn.LSTMCell(1, 1).double()
x = torch.zeros(1, 1, dtype=torch.float64)
old = torch.full_like(x, 2., requires_grad=True)

def step(exposure):
    with torch.no_grad():
        for param in cell.parameters():
            param.zero_()
        gate = torch.tensor([.5, .75, .4, exposure], dtype=x.dtype)
        bias = torch.logit(gate)
        bias[2] = torch.atanh(gate[2])
        cell.bias_ih.copy_(bias)
    h, c = cell(x, (torch.zeros_like(x), old))
    derivative, = torch.autograd.grad(c.sum(), old)
    return h.item(), c.item(), derivative.item()

low, high = step(.1), step(.9)
for result in (low, high):
    print([round(v, 4) for v in result])
assert abs(low[1] - 1.7) < 1e-9
assert low[1:] == high[1:]
assert abs(high[0] / low[0] - 9) < 1e-9
assert abs(low[2] - .75) < 1e-9
```

```text
[0.0935, 1.7, 0.75]
[0.8419, 1.7, 0.75]
```

## Reading the result

The two hidden outputs differ by a factor of nine. The new cell and its derivative agree. Setting both weight matrices to zero makes the gate values independent of input and history, isolating the direct retention path. Real learned gates change with context. In particular a different visible output can affect the next step's gates.

A single ordinary PyTorch layer of input width d and hidden width h has four input matrices, four recurrent matrices and two sets of four bias vectors. This totals 4h(d+h+2) parameters. The extra computation buys separate read and write controls. Measure throughput and accuracy on sequences long enough to expose the tradeoff.

## Interview questions

### Why keep two tensors between chunks?

The next gates use the previous hidden output while the additive update uses the previous cell. Passing only one changes the state transition even if shapes are compatible.

### What if input and forget gates are both near zero?

Little of either source enters the cell. The next hidden output is then near zero regardless of the output gate. A model can learn such a reset near boundaries.

### Does a high forget bias solve vanishing gradients?

It encourages early retention at initialization. Data-dependent gates, output saturation and other paths still matter. Check gradient norms and quality as a function of dependency length.

## Revision

Read f as retention, i times g as the write and o as exposure. Follow both state tensors and distinguish the direct path derivative from the full recurrent derivative.
