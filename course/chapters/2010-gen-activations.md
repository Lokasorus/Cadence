{"id": "gen-activations", "p": "ai", "g": "Generative AI", "title": "Activation functions", "level": "Intermediate", "tags": ["Choose a nonlinearity by examining values and derivatives", "ML"], "prerequisites": "Derivatives, neural layers and numerical tensors", "related": ["gen-network", "gen-deep", "gen-softmax"], "sources": {"Dive into Deep Learning · Multilayer perceptrons": "https://d2l.ai/chapter_multilayer-perceptrons/mlp.html", "PyTorch · Automatic differentiation": "https://docs.pytorch.org/tutorials/beginner/basics/autogradqs_tutorial.html"}, "date": "2027-01-01", "module": "ML"}

## Choose a nonlinearity by examining values and derivatives

A hidden unit receives inputs from minus eight to eight. A sigmoid maps this broad range into a narrow interval. That bounded output is useful for a gate, but many large inputs receive tiny derivatives. A rectifier passes large positive values with slope one and removes negative values entirely. Which behavior helps depends on what the layer represents and how gradients must travel through it.

An activation is usually an elementwise transformation applied after an affine map. It changes the function a network can represent and the local multiplier seen during backpropagation. A hidden activation need not look like a probability. The output contract determines whether independent sigmoid probabilities, a categorical softmax or an unrestricted numerical prediction is appropriate.

## Compare four common functions

Sigmoid maps real numbers to (0,1) and has maximum derivative one quarter at zero. Hyperbolic tangent is centered around zero with outputs between minus one and one. It also saturates at large magnitudes. ReLU returns zero for negative inputs and the input otherwise. Its derivative is one on the positive side and zero on the negative side. At the corner the mathematical derivative is undefined. PyTorch uses zero there for ReLU.

```math
\sigma(x)=\frac{1}{1+e^{-x}},\qquad
\sigma'(x)=\sigma(x)(1-\sigma(x))
```

```math
\tanh'(x)=1-\tanh^2(x),\qquad
\operatorname{ReLU}(x)=\max(0,x)
```

The exact Gaussian error linear unit, GELU, multiplies x by the standard normal cumulative distribution at x. It smoothly attenuates much of the negative range. Unlike ReLU it can produce small negative values and its derivative can also be negative over part of the domain. Many transformer feed-forward networks use smooth or gated activations. Always match the trained architecture when restoring a checkpoint.

```dot
"Preactivation x" -> "Sigmoid gate"
"Preactivation x" -> "Centered tanh"
"Preactivation x" -> "Rectified value"
"Preactivation x" -> "Smooth GELU"
"Sigmoid gate" -> "Local derivative"
"Centered tanh" -> "Local derivative"
"Rectified value" -> "Local derivative"
"Smooth GELU" -> "Local derivative"
```

## Worked example

At input two the sigmoid is approximately 0.8808. Its derivative is 0.8808 times 0.1192, about 0.105. At eight the derivative is only about 0.000335. At minus two ReLU gives zero output and zero derivative. A leaky rectifier with negative slope 0.1 gives minus 0.2 and derivative 0.1. These are local effects. The actual gradient also depends on upstream error signals and weights.

The code differentiates the sum of elementwise outputs. Because each output depends only on the input at the same position, this returns the individual derivative at each coordinate. That shortcut would have a different meaning for softmax, where every output depends on all logits.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `gen-activations.py` and run `python gen-activations.py` with Python 3.11 or newer.

```python
import torch
from torch.nn import functional as F

x = torch.tensor([-8., -2., 0., 2., 8.], dtype=torch.float64, requires_grad=True)
functions = {"sigmoid": torch.sigmoid, "tanh": torch.tanh,
             "relu": torch.relu, "gelu": F.gelu}
for name, fn in functions.items():
    values = fn(x)
    grad, = torch.autograd.grad(values.sum(), x)
    assert grad.shape == x.shape and torch.isfinite(grad).all()
    print(name, [f"{v:.4f}" for v in grad.tolist()])
    if name == "sigmoid":
        torch.testing.assert_close(grad, values * (1-values))
    if name == "relu":
        torch.testing.assert_close(grad, (x > 0).to(x.dtype))

leaky = F.leaky_relu(x, negative_slope=0.1)
slope, = torch.autograd.grad(leaky.sum(), x)
assert abs(slope[1].item() - 0.1) < 1e-12
print("negative slope", slope[1].item())
```

```text
sigmoid ['0.0003', '0.1050', '0.2500', '0.1050', '0.0003']
tanh ['0.0000', '0.0707', '1.0000', '0.0707', '0.0000']
relu ['0.0000', '0.0000', '0.0000', '1.0000', '1.0000']
gelu ['-0.0000', '-0.0852', '0.5000', '1.0852', '1.0000']
negative slope 0.1
```

## Reading the result

Sigmoid and tanh lose sensitivity in both tails. The rectifier preserves unit slope at large positive inputs. Smooth GELU has derivative one half at zero. Rounded values near zero can conceal small nonzero gradients, so the assertions operate on the original tensors. A permanently inactive ReLU can receive no gradient from its own negative branch. Input scaling, initialization and learning rate can contribute.

Every elementwise function takes O(n) work for n activations. Kernel fusion, memory movement and transcendental operations affect actual throughput. Compare alternatives under the same training budget and measure validation performance, runtime and activation distributions. Logging aggregate rates of inactive units is typically more useful and less sensitive than storing raw activations from user text.

## Interview questions

### Why can repeated sigmoids weaken early gradients?

Backpropagation multiplies local derivatives along a path. Repeated factors no greater than one quarter can shrink the signal unless other factors compensate.

### Why use a sigmoid for independent labels and softmax for one exclusive choice?

Independent sigmoid outputs can all be high or low. Softmax distributes one unit of mass across competing alternatives.

### Does switching to a leaky rectifier always fix training?

It preserves a small negative-side derivative but cannot correct invalid labels, exploding weights, poor normalization or a mismatched objective. Diagnose those separately and compare on the same data.

## Revision

Choose activations by output range and derivative behavior. Check saturation and corner conventions, and distinguish independent elementwise functions from normalization across classes.
