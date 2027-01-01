{"id": "project-finetuned", "p": "ai", "g": "Generative AI", "title": "Fine-tuned assistant", "level": "Advanced", "tags": ["Fine-tune and reload a small study assistant on CPU", "Projects"], "prerequisites": "Recurrent language models, token loss and optimization", "related": ["llm-sft", "opt-full", "ai-llmops"], "sources": {"Hugging Face TRL · SFT Trainer": "https://huggingface.co/docs/trl/en/sft_trainer", "PyTorch · GRU": "https://docs.pytorch.org/docs/2.16/generated/torch.nn.GRU.html", "Hugging Face · Fine-tuning": "https://huggingface.co/docs/transformers/en/training"}, "date": "2027-01-01", "module": "Projects"}

## Fine-tune and reload a small study assistant on CPU

A study application wants consistent answers to short vocabulary questions. The existing model responds with a bare definition. The desired response begins with a fixed label and ends cleanly so another component can display the definition. This is a useful supervised fine-tuning experiment because the desired behavior is stable and easy to test.

A model must have something to adapt. First train a tiny recurrent language model on bare question-answer pairs. Save its behavior on a fixed prompt. Continue training the same weights on demonstrations with a labeled answer. Finally load the adapted weights into a fresh model and generate until the end token. This makes the difference between training a base and adapting an existing model observable in a few seconds on CPU.

## Place the loss on the response

For a prompt consisting of a concept and a separator, the state after the separator predicts the first answer token. During training the next state receives the reference answer token. This is teacher forcing. During inference it receives the model's own prediction. A low training loss therefore needs a separate generation test.

The vocabulary contains a dedicated end symbol. Include that symbol in the targets, or the model receives no direct incentive to stop. The prompts have a common length and each stage uses answers of equal length, so the program needs no padding. Variable-length examples would need masks for both padding and prompt positions.

```dot
"Bare answers" -> "Train base GRU"
"Train base GRU" -> "Baseline generation"
"Train base GRU" -> "Update same weights"
"Labeled answers" -> "Update same weights"
"Update same weights" -> "Save and reload"
"Save and reload" -> "Check complete replies"
```

## Worked example

Use two concepts with different answers and the same output style. The base learns `queue ? first in first out END`. The adapted target inserts `definition` after the question mark. Check every generated token, including termination, for both concepts. Save only the weights in a temporary directory and reload with the same architecture and vocabulary.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `project-finetuned.py` and run `python project-finetuned.py` with Python 3.11 or newer.

```python
import tempfile
from pathlib import Path
import torch
from torch import nn
from torch.nn import functional as F

torch.manual_seed(7)
torch.set_num_threads(1)
facts = {"queue": "first in first out", "stack": "last in first out"}
vocab = "queue stack ? first last in out definition END".split()
index = {word: i for i, word in enumerate(vocab)}

def ids(text):
    return [index[w] for w in text.split()]

class Tutor(nn.Module):
    def __init__(self):
        super().__init__()
        self.emb = nn.Embedding(len(vocab), 12)
        self.rnn = nn.GRU(12, 24, batch_first=True)
        self.head = nn.Linear(24, len(vocab))

    def forward(self, tokens):
        output, _ = self.rnn(self.emb(tokens))
        return self.head(output)

def fit(model, prefix, rate):
    model.train()
    data = torch.tensor([ids(f"{q} ? {prefix}{a} END") for q, a in facts.items()])
    optimizer = torch.optim.Adam(model.parameters(), lr=rate)
    for _ in range(160):
        logits = model(data[:, :-1])[:, 1:, :]
        labels = data[:, 2:]
        loss = F.cross_entropy(logits.flatten(0, 1), labels.flatten())
        optimizer.zero_grad()
        loss.backward()
        optimizer.step()

@torch.no_grad()
def answer(model, topic):
    model.eval()
    tokens = ids(topic + " ?")
    for _ in range(8):
        logits = model(torch.tensor([tokens]))[0, -1]
        nxt = int(logits.argmax())
        if vocab[nxt] == "END":
            return " ".join(vocab[i] for i in tokens[2:])
        tokens.append(nxt)
    raise RuntimeError("unfinished answer")

tutor = Tutor()
fit(tutor, "", 0.04)
print("before", answer(tutor, "queue"))
assert all(answer(tutor, q) == a for q, a in facts.items())
fit(tutor, "definition ", 0.015)
with tempfile.TemporaryDirectory() as folder:
    path = Path(folder) / "weights.pt"
    torch.save(tutor.state_dict(), path)
    restored = Tutor()
    restored.load_state_dict(torch.load(path, weights_only=True))
    for topic, expected in facts.items():
        result = answer(restored, topic)
        assert result == "definition " + expected
        print(topic, result)
```

```text
before first in first out
queue definition first in first out
stack definition last in first out
```

## Reading the result

The loss excludes the position predicting the separator. For the adapted queue example, the state at the separator predicts `definition`, the next state predicts `first` and the final supervised position predicts `END`. During generation the code recomputes the short prefix each time. Reusing the GRU hidden state would avoid processing earlier tokens repeatedly.

Both tests use examples the model has seen. Success demonstrates adaptation, stopping and serialization. It says nothing about novel concepts. A realistic evaluation would hold out entire wording families, inspect response format and correctness independently, and check older capabilities for forgetting. Two memorized definitions cannot establish readiness for a general tutoring product.

## Decide whether to fine-tune

A fixed prefix alone can be inserted by ordinary formatting code. The exercise makes the learning signal visible. Real adaptation is more compelling for repeated nuanced instructions or a domain-specific response style that prompting handles inconsistently. Keep changing facts in a maintained retrieval source. For a release, version the vocabulary, architecture, data permissions, inference settings and evaluation set alongside the weights.

## Interview questions

### Why create a new optimizer for the second stage?

It permits a smaller learning rate and clears the old moment estimates. The model parameters persist, so adaptation still starts from the trained base.

### How can a low loss coexist with a bad generated answer?

Training conditions on reference prefixes. A wrong early prediction at inference changes later inputs and can compound errors. Test free generation with explicit stopping rules.

### What would a meaningful baseline look like?

Compare a prompted base, a deterministic formatter and the adapted model on held-out questions. Include latency, maintenance effort and factual regressions.

## Revision

Start from a measured baseline, supervise the correct answer positions and termination, then reload and test complete generations. Distinguish memorization from generalization.
