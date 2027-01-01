{"id": "gen-rnn", "p": "ai", "g": "Generative AI", "title": "RNN", "level": "Intermediate", "tags": ["Carry information through a recurrent hidden state", "NLP"], "prerequisites": "Matrices, tanh and sequence representations", "related": ["gen-contextual", "gen-backprop", "gen-activations"], "sources": {"PyTorch · RNN": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.RNN.html", "Dive into Deep Learning · Backpropagation": "https://d2l.ai/chapter_multilayer-perceptrons/backprop.html"}, "date": "2027-01-01", "module": "NLP"}

## Carry information through a recurrent hidden state

A support classifier reads a message one token at a time. The last word works is ambiguous without knowing whether the preceding word was never. A recurrent neural network (RNN) maintains a hidden state that changes with each input. It uses the same transition at every position, so the number of learned parameters stays fixed as a message grows.

For a single sequence, x is a column of input features and h is a column of hidden features. The input matrix maps the current observation into hidden space. The recurrent matrix maps the previous state into that same space. Add a bias and apply an elementwise nonlinearity.

```math
h_t=\tanh(W_x x_t+W_h h_{t-1}+b)
```

Unroll three steps on paper. Each step has a distinct state and shares the same W matrices. For sequence classification a head can read the final valid state. For tagging it can read every state. To process long streams in chunks, pass the state at the end of one chunk into the next for that same stream.

## The backward path also repeats

A loss attached to the final state sends a derivative through every earlier transition. Each local derivative includes the recurrent matrix and a diagonal factor whose entries are one minus the squared hidden coordinates. Saturated tanh units make these factors small. Products can shrink or grow rapidly. Gradient clipping limits extreme updates, while gates can create a shorter route for retained information.

```dot
"Initial zero" -> "Step 1" -> "Step 2" -> "Step 3"
"Input +1" -> "Step 1"
"Input 0" -> "Step 2"
"Input -1" -> "Step 3"
"Step 3" -> "Final state"
```

## Worked example

Use one scalar input, one hidden unit and zero bias. Set the input weight to one and recurrence to one half. The first input gives tanh(1), about 0.762. The next input is zero but the state becomes tanh(0.381), about 0.363. The last input subtracts one. Compare this calculation to a PyTorch layer and then split the sequence after the second input.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-rnn.py` and run `python gen-rnn.py` with Python 3.11 or newer.

```python
import torch
from torch import nn

rnn = nn.RNN(1, 1, batch_first=True, bias=False)
with torch.no_grad():
    rnn.weight_ih_l0.fill_(1.)
    rnn.weight_hh_l0.fill_(.5)
x = torch.tensor([[[1.], [0.], [-1.]]], requires_grad=True)
out, last = rnn(x)
h = torch.zeros(1, 1)
trace = []
for token in x.unbind(dim=1):
    h = torch.tanh(token + .5 * h)
    trace.append(h)
assert torch.allclose(out, torch.stack(trace, dim=1))
_, carried = rnn(x[:, :2])
_, resumed = rnn(x[:, 2:], carried)
assert torch.allclose(resumed, last)
_, reversed_last = rnn(x.flip(1))
assert not torch.allclose(last, reversed_last)
last.sum().backward()
for row in (out, x.grad):
    print([round(v, 4) for v in row.flatten().tolist()])
```

```text
[0.7616, 0.3634, -0.6741]
[0.0497, 0.2367, 0.5455]
```

## Reading the result

The first line shows states. The second gives sensitivities of the final state to each input. The earliest input passes through two extra factors of one half and two extra tanh derivatives. Reversing the sequence preserves its bag of words while changing its final state. Carrying the state across chunks preserves the forward result.

With batch-first input the output has shape (batch,time,hidden). The returned final state keeps the layer and direction axis first, here (1,1,1). On padded batches, a zero input can still change the state as the second step demonstrated. Pack variable-length sequences or select each example's last valid output.

A dense step with input width d and hidden width h costs order dh plus h squared. Streaming inference needs only the current state per layer. Training through all steps retains intermediate activations. Detaching between chunks limits memory and also cuts gradient paths across those boundaries.

## Interview questions

### Why reset state between users?

Carrying state changes predictions for the next user based on an unrelated history. Scope state to a sequence identity, handle reordered batches and clear it at boundaries.

### Can the network process every time step simultaneously?

Input projections can be batched, but this nonlinear state transition needs the preceding state. Parallelism across independent sequences is easier.

### Is a bidirectional RNN suitable for live autocomplete?

Its backward direction would need future input. A complete sentence tagging task can supply that context. Live completion requires a causal state or explicitly delayed output.

## Revision

Draw the shared transition, distinguish the full output from the last valid state and trace how derivatives travel across time.
