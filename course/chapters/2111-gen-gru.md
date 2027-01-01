{"id": "gen-gru", "p": "ai", "g": "Generative AI", "title": "GRU", "level": "Intermediate", "tags": ["Use a learned interpolation to update one recurrent state", "NLP"], "prerequisites": "Recurrent transitions, sigmoid and matrix multiplication", "related": ["gen-lstm", "gen-rnn"], "sources": {"PyTorch · GRU": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.GRU.html", "PyTorch · LSTM": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.LSTM.html"}, "date": "2027-01-01", "module": "NLP"}

## Use a learned interpolation to update one recurrent state

A stream of sensor captions might mention rain once and then spend several steps describing the same scene. Updating every feature equally on every word wastes information. A gated recurrent unit (GRU) learns how much of its previous state to carry forward and how much of a newly proposed state to accept.

## Reset and update control different operations

The reset gate r and update gate z each use a sigmoid of an input projection plus a hidden projection. The candidate n uses tanh. In the PyTorch convention the reset gate scales the recurrent contribution to the candidate after projection. The update gate weights the old state in the final interpolation. Here the a terms are input projections including bias and the b term is a recurrent bias.

```math
n_t=\tanh(a_t+r_t\odot(W h_{t-1}+b)),\qquad
h_t=(1-z_t)\odot n_t+z_t\odot h_{t-1}
```

When z is near one, the new state barely moves even if r is near zero. Resetting the candidate's dependence on history does not directly clear the carry path. Some texts define the update gate as the coefficient on the candidate. Check the equation before interpreting a plot of gate activations.

## Compare to a separate cell

A GRU uses the same state for storage and exposure. There is no second cell tensor or independent output gate. At equal input and state widths a typical GRU computes three blocks where an LSTM computes four. An LSTM can expose a small hidden output while preserving a large cell. A GRU has fewer controls but may be adequate for shorter streams.

```dot
"Old state .8" -> "Recurrent proposal" [label="reset"]
"New feature" -> "Recurrent proposal"
"Recurrent proposal" -> "Mix" [label="1 - z"]
"Old state .8" -> "Mix" [label="z"]
"Mix" -> "Next state"
```

## Worked example

Choose a scalar old state of 0.8. The input contribution is minus 0.2 and the recurrent projection doubles the old state. With reset 0.25, the candidate is tanh of 0.2. A retention coefficient of 0.75 produces 0.6 plus one quarter of that candidate. Change each gate separately and compare an explicit formula against a library cell.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-gru.py` and run `python gen-gru.py` with Python 3.11 or newer.

```python
import math
import torch
from torch import nn

unit = nn.GRUCell(1, 1).double()
old = torch.tensor([[.8]], dtype=torch.float64)
x = torch.tensor([[-.2]], dtype=torch.float64)

def run(r, z):
    with torch.no_grad():
        for p in unit.parameters():
            p.zero_()
        unit.bias_ih[:2] = torch.logit(torch.tensor([r, z], dtype=x.dtype))
        unit.weight_ih[2, 0] = 1.
        unit.weight_hh[2, 0] = 2.
        actual = unit(x, old).item()
    proposal = math.tanh(-.2 + r * 1.6)
    expected = z * .8 + (1 - z) * proposal
    assert math.isclose(actual, expected, abs_tol=1e-10)
    print(r, z, round(proposal, 4), round(actual, 4))
    return actual

base = run(.25, .75)
higher_reset = run(.75, .75)
less_carry = run(.25, .1)
assert less_carry < base < higher_reset
```

```text
0.25 0.75 0.1974 0.6493
0.75 0.75 0.7616 0.7904
0.25 0.1 0.1974 0.2576
```

## Reading the result

Increasing r lets a larger positive contribution reach the candidate. Decreasing z moves the result toward the smaller candidate in this particular example. If the candidate exceeded the old state the ordering would change. Read the gate together with the values it mixes.

The packed parameter order is reset, update, candidate. A scalar example with zero recurrent bias cannot distinguish applying reset before and after the recurrent matrix. In two dimensions a matrix that swaps coordinates followed by unequal reset factors produces a different result from resetting first and then swapping. Check this convention when porting weights.

For input width d and hidden width h, a PyTorch cell with two bias vectors has 3h(d+h+2) parameters. Sequence processing remains serial along time. Reducing parameter count need not yield a proportional improvement in wall time.

## Interview questions

### Can the state grow indefinitely by accumulating proposals?

For finite inputs the candidate is bounded by tanh. Each coordinate is a convex mixture of its old value and that bounded proposal, so a state initialized between minus one and one stays within those bounds.

### How can you carry state across a padded batch?

Compute a proposed update, then choose the old state for rows whose lengths have been exhausted. Packed sequence utilities provide another option. Padding tokens alone do not freeze recurrence.

### How would you choose between a GRU and LSTM?

Fix splits and compare at a matched latency or parameter budget. Break errors down by sequence length and dependency distance, and include memory per active stream.

## Revision

Reset controls the history used to propose a state. Update controls how much history survives directly. Write down the convention before comparing frameworks.
