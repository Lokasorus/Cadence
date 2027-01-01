{"id": "opt-local", "p": "ai", "g": "Generative AI", "title": "Local deployment", "level": "Intermediate", "tags": ["Package a local model with the exact input and output mappings", "Optimization"], "prerequisites": "Model inference, checkpoint loading and evaluation", "related": ["opt-inference", "llm-architecture", "llm-evaluation"], "sources": {"PyTorch · Saving and loading models": "https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html", "llama.cpp · Local inference": "https://github.com/ggml-org/llama.cpp", "Hugging Face · Text generation": "https://huggingface.co/docs/transformers/en/llm_tutorial"}, "date": "2027-01-01", "module": "Optimization"}

## Package a local model with the exact input and output mappings

A model can load successfully and still give the wrong answer because the vocabulary order or class labels changed. A deployable local artifact includes the architecture specification, weights, tokenizer or preprocessing settings, output mapping and evaluation examples. The runtime must agree with all of them. Running locally removes a network dependency for inference, but does not remove the need to validate versions, resource limits and data handling.

## Size the target machine

Count weight bytes, temporary buffers, runtime overhead and the key-value cache for intended context lengths and concurrency. Quantized weights can reduce storage, but the selected backend must support the format. Measure peak resident memory and time to the first useful result after startup. A request that fits after warm-up can still fail when two model copies coexist during an update.

For a decoder deployment, record special tokens, chat template, context policy, sampling options and stop IDs. Lightweight runtimes can use a model-specific converted format. A filename alone cannot establish that a conversion preserved the expected tokenizer and outputs. Compare known prompts with a reference implementation at the intended precision.

## Separate build and load

Publish an immutable bundle to a staging location. Validate trusted provenance before loading and restrict accepted artifact types. Load into a fresh runtime, run representative probes, then switch the serving pointer. Keep the previous compatible bundle available for rollback. A local process can still leak text through logs or a broadly exposed endpoint. Bind only the interfaces required by the application.

```dot
"Model weights" -> "Staged bundle"
"Vocabulary and labels" -> "Staged bundle"
"Staged bundle" -> "Fresh CPU runtime"
"Fresh CPU runtime" -> "Known-answer probes"
"Known-answer probes" -> "Accept or roll back"
```

## Worked example

Package a tiny offline intent classifier. Its three input coordinates count explain, schedule and move. Two output rows represent study and plan. Save only the state dictionary and a JSON manifest. Restore them in a fresh layer and run golden examples. Swap the label order in a copy of the manifest to demonstrate a failure that shape checks cannot detect.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `opt-local.py` and run `python opt-local.py` with Python 3.11 or newer.

```python
import json
from pathlib import Path
from tempfile import TemporaryDirectory
import torch
from torch import nn

spec = {"version": 1, "words": ["explain", "schedule", "move"],
        "labels": ["study", "plan"]}
probes = {"explain trees": "study", "move session": "plan"}
layer = nn.Linear(3, 2, bias=False)
with torch.no_grad():
    layer.weight.copy_(torch.tensor([[2., 0., 0.], [0., 2., 2.]]))

def load(folder):
    config = json.loads((folder / "model.json").read_text(encoding="utf8"))
    if config["version"] != 1:
        raise ValueError("unsupported bundle")
    words, labels = config["words"], config["labels"]
    net = nn.Linear(len(words), len(labels), bias=False)
    net.load_state_dict(torch.load(folder / "weights.pt", map_location="cpu",
                                   weights_only=True), strict=True)
    net.eval()

    @torch.inference_mode()
    def predict(text):
        tokens = text.casefold().split()
        x = torch.tensor([tokens.count(w) for w in words], dtype=torch.float32)
        y = net(x)
        if (y == y.max()).sum().item() != 1:
            return "review"
        return labels[y.argmax().item()]

    if any(predict(q) != label for q, label in probes.items()):
        raise ValueError("probe mismatch")
    return predict

with TemporaryDirectory() as tmp:
    root = Path(tmp)
    torch.save(layer.state_dict(), root / "weights.pt")
    path = root / "model.json"
    path.write_text(json.dumps(spec), encoding="utf8")
    predict = load(root)
    print(predict("Schedule graphs"), predict("unknown"))
    path.write_text(json.dumps(dict(spec, labels=["plan", "study"])), encoding="utf8")
    try:
        load(root)
    except ValueError as error:
        print(error)
    else:
        raise AssertionError("invalid mapping accepted")
```

```text
plan review
probe mismatch
```

## Reading the result

The first bundle loads and maps Schedule to the planning label. Unknown input produces equal scores and is routed for review. The second bundle has exactly the same parameter shape and values. Its reversed labels fail a known-answer probe. A real validation set should cover tokenization, uncommon symbols, truncation and the most important decisions.

The program performs a genuine local CPU save and reload for a small classifier. It does not download or deploy an LLM. A production runtime also needs concurrency limits, cancellation, health checks and a clear policy for incompatible updates. Load only trusted bundles even when restricting the loader to weights.

## Evaluate locality

Measure cold-start and steady-state behavior separately. Test while offline, including tokenizer and configuration loading. Review whether telemetry, fallback services or update checks still send data elsewhere. If inference runs on a shared machine, isolate stored inputs and outputs by user.

## Interview questions

### Why keep known answers outside the bundle in this exercise?

Independent probes catch a producer that changes labels and accidentally changes its own expected answers too. Maintain the test suite under a separate review process.

### Is matching the model width sufficient for compatibility?

A different token order or feature extractor can feed every weight the wrong signal. Verify both the representation and the meaning of the output indices.

### How can an update avoid a partial model load?

Stage a complete generation, verify all files and run probes before switching readers. Keep existing requests on the previous generation until they complete.

## Revision

Deploy the model together with its preprocessing and label contract. Test a fresh offline load, measure peak resources and retain a verified rollback bundle.
