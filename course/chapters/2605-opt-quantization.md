{"id": "opt-quantization", "p": "ai", "g": "Generative AI", "title": "Quantization", "level": "Intermediate", "tags": ["Measure rounding error, clipping and the price of a shared scale", "Optimization"], "prerequisites": "Floating-point numbers, arrays and error metrics", "related": ["opt-qlora", "gen-matrices", "gen-loss"], "sources": {"PyTorch · Quantize per tensor": "https://docs.pytorch.org/docs/2.16/generated/torch.quantize_per_tensor.html", "Hugging Face · Bitsandbytes": "https://huggingface.co/docs/transformers/en/quantization/bitsandbytes"}, "date": "2027-01-01", "module": "Optimization"}

## Measure rounding error, clipping and the price of a shared scale

A model uses floating-point weights, but an inference target has limited memory bandwidth. Quantization represents values with fewer possible levels. Smaller storage can reduce memory traffic. Useful speedups also depend on whether the hardware and kernels operate efficiently on the selected representation.

## Map an interval onto integer codes

An affine quantizer uses a positive scale s and integer zero point z. Divide a value by s, round, add z and clip to the integer range. Reconstruction subtracts z and multiplies by s. Representing zero exactly matters for padding and sparsity. A symmetric signed quantizer often uses z equal to zero and a balanced interval such as minus 127 through 127.

```math
q=\operatorname{clip}(\operatorname{round}(x/s)+z,q_{\min},q_{\max}),\qquad
\widehat{x}=s(q-z)
```

For a value inside the representable range and nearest rounding, the reconstruction error is at most about s divided by two. Once clipping occurs, that bound no longer applies. One very large outlier can inflate a tensor-wide scale and erase variation in smaller channels. Per-channel scales trade extra metadata and implementation complexity for a better local fit.

## Choose calibration data carefully

Post-training quantization can estimate ranges using representative calibration examples. A percentile threshold may reduce rounding error on ordinary inputs while clipping rare extremes. Quantization-aware training simulates the numerical constraint during optimization. In either case measure downstream task quality and rare slices in addition to reconstruction error.

```dot
"Two weight rows" -> "One shared scale"
"Two weight rows" -> "Scale per row"
"One shared scale" -> "Rounded codes"
"Scale per row" -> "Row-specific codes"
"Rounded codes" -> "Compare errors"
"Row-specific codes" -> "Compare errors"
```

## Worked example

Use a small row containing 0.1, 0.2 and minus 0.3 alongside a row with a weight of 100. Under one symmetric scale the smallest nonzero magnitude is about 0.787. Every value in the first row rounds to zero. Give each row its own scale, then examine what happens to a new activation that exceeds its calibrated range.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `opt-quantization.py` and run `python opt-quantization.py` with Python 3.11 or newer.

```python
import numpy as np

W = np.array([[.1, .2, -.3], [100., 2., -1.]], dtype=np.float32)

def quantize(x, scale):
    if not np.all(np.isfinite(x)) or not np.all(np.isfinite(scale) & (scale > 0)):
        raise ValueError("invalid input")
    codes = np.clip(np.rint(x / scale), -127, 127).astype(np.int8)
    return codes, codes.astype(np.float32) * scale

def fit(x, axis):
    peak = np.max(np.abs(x), axis=axis, keepdims=True)
    return np.where(peak == 0, 1., peak / 127)

shared = fit(W, None)
local = fit(W, 1)
global_q, global_w = quantize(W, shared)
row_q, row_w = quantize(W, local)
for codes, restored in [(global_q, global_w), (row_q, row_w)]:
    print(codes[0].tolist(), round(float(abs(W[0]-restored[0]).max()), 5))
assert not global_q[0].any()
assert (abs(W - row_w) <= local/2 + 1e-6).all()
_, clipped = quantize(np.array([200.]), shared)
print("clipped", round(float(clipped.item()), 1))
assert np.isclose(clipped.item(), 100.)
assert np.all(fit(np.zeros((2, 3)), 1) == 1.)
```

```text
[0, 0, 0] 0.3
[42, 85, -127] 0.00079
clipped 100.0
```

## Reading the result

The small row survives with per-row codes. The value 200 reconstructs as 100 under a range calibrated to 100, illustrating saturation. Clipping before casting is essential. A narrowing integer cast by itself can wrap or otherwise misrepresent out-of-range values.

For this two-by-three matrix the int8 codes occupy six bytes and the two float32 row scales add eight. The original float32 values occupy 24 bytes. A real packed format may add zero points, alignment and auxiliary tables. A fourfold reduction in code size therefore does not always imply a fourfold reduction in the full model.

## Verify model behavior

Run the same inputs through floating and quantized models. Check representative layer errors, output ranking changes, exact task success and latency after warm-up. Compare quantized throughput on the actual execution backend. Reconstructing an entire matrix into floats before every operation can erase the expected gain.

## Interview questions

### Why can an all-zero channel use a scale of one?

Every original value maps to code zero and reconstructs exactly. A positive fallback avoids dividing by zero and does not change that channel.

### When might asymmetric quantization help?

If values occupy a shifted interval, assigning zero a noncentral code can devote more levels to the observed range. The target kernel must support its zero-point arithmetic.

### Can low mean error hide severe failures?

A few critical features or outlier inputs can change predictions while the average stays small. Inspect worst cases, per-channel errors and task metrics by slice.

## Revision

Compute the effective step size, distinguish rounding from saturation and count metadata. Evaluate predictions and hardware behavior alongside compression.
