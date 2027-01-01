{"id": "llm-instruction", "p": "ai", "g": "Generative AI", "title": "Instruction tuning", "level": "Intermediate", "tags": ["Teach a model which task a request specifies", "LLMs"], "prerequisites": "Pretraining, classification and train-test separation", "related": ["llm-pretraining", "gen-supervised", "gen-fit"], "sources": {"Wei et al. · Finetuned language models are zero-shot learners": "https://arxiv.org/abs/2109.01652", "Ouyang et al. · Instruction following with human feedback": "https://arxiv.org/abs/2203.02155", "Hugging Face · Chat templates": "https://huggingface.co/docs/transformers/en/chat_templating"}, "date": "2027-01-01", "module": "LLMs"}

## Teach a model which task a request specifies

The same text can support different answers. Given red blue green, a user may request the first word, the last word or the number of words. A model trained only on passages without explicit instructions might continue the list. Instruction tuning supplies demonstrations that connect a request, its input and a desired response. The goal is reliable behavior on new requests, including formulations absent from training.

## Design the mixture before optimizing

Represent a training record as a task identity for analysis, a user-facing instruction, optional context and the target answer. The identity need not be visible to the model. Vary the phrasing, length and order of fields while keeping the intended answer clear. Pair different instructions with the same input so a shortcut based only on the passage fails. Include examples where essential information is missing and specify how to ask for clarification.

If one task supplies a million rows while ten others supply a thousand each, uniform sampling over rows heavily favors the largest task. A mixture can sample task i proportionally to a power of its size. Exponent one reproduces the row proportions. Exponent zero gives each nonempty task equal probability. Intermediate values reduce the imbalance while avoiding extreme repetition of small tasks.

```math
p_i=\frac{n_i^\alpha}{\sum_j n_j^\alpha}
```

Instruction tuning describes the capability being taught. Supervised fine-tuning describes one way to optimize for it. Preference training can refine behavior afterward. Prompt examples at inference also illustrate tasks, but disappear when the request ends unless explicitly stored.

```dot
"Same input" -> "First word request"
"Same input" -> "Last word request"
"First word request" -> "Target red"
"Last word request" -> "Target green"
"Target red" -> "Balanced training set"
"Target green" -> "Balanced training set"
```

## Worked example

Build an instruction-conditioned selector for two operations. Its candidate responses are the first and last word. Use a bag of instruction words as features and learn a two-way softmax classifier. The tiny output space makes the shortcut visible. Test held-out formulations with the same input and a genuinely unknown instruction. The example has no general language generation ability.

## Implementation

Install NumPy with `python -m pip install numpy` in a virtual environment.

Save as `llm-instruction.py` and run `python llm-instruction.py` with Python 3.11 or newer.

```python
import numpy as np

pairs = [("give first", 0), ("choose first", 0),
         ("give last", 1), ("choose last", 1)]
vocab = sorted(set(" ".join(q for q, _ in pairs).split()))

def vector(q):
    return np.array([float(w in q.split()) for w in vocab])

X = np.stack([vector(q) for q, _ in pairs])
targets = np.eye(2)[[label for _, label in pairs]]
W = np.zeros((len(vocab), 2))
for _ in range(100):
    logits = X @ W
    ex = np.exp(logits - logits.max(axis=1, keepdims=True))
    probs = ex / ex.sum(axis=1, keepdims=True)
    W -= .5 * X.T @ (probs - targets) / len(X)

def answer(q, passage):
    words = passage.split()
    scores = vector(q) @ W
    if not words or abs(scores[0] - scores[1]) < .1:
        return "clarify"
    return (words[0], words[-1])[scores.argmax()]

text = "red blue green"
answers = [answer(q, text) for q in ["return first", "return last", "length"]]
print(answers)
assert answers == ["red", "green", "clarify"]
sizes = np.array([900., 100.])
p = sizes ** .5
print((p / p.sum()).tolist())
```

```text
['red', 'green', 'clarify']
[0.75, 0.25]
```

## Reading the result

The learned weights use first and last. Return is absent from the vocabulary, so success shows transfer of a familiar cue to a new phrasing. It does not prove that the model understands synonyms. Asking for the opening word also lacks a learned cue. The clarification threshold is a chosen rule. For task sizes 900 and 100 the square-root mixture samples them in a three-to-one ratio.

## Measure generalization at several levels

Hold out new examples for familiar templates, new templates for familiar tasks and entire task families separately. Report results at each level. Review counterexamples where the model follows output style but does the wrong operation. Include format checks, exact task checks and human review where multiple answers are reasonable.

For a chat model, serialize examples using the tokenizer's training template. A mismatch between the training suffix and the production assistant prefix can turn a well-formed demonstration into an unfamiliar completion task.

## Interview questions

### Why pair instructions on identical inputs?

It isolates whether the instruction changes the answer. A predictor that always returns the first word gets at most half of a balanced first-versus-last test with different endpoints.

### Does equal task sampling guarantee equal training influence?

Longer responses can contribute many more loss terms and some examples have larger gradients. Inspect token counts and the loss reduction alongside sampling probabilities.

### How can a model improve format while losing accuracy?

Demonstrations may reward a polished response pattern even for incorrect content. Grade structure and task correctness independently, and retain held-out tests for previous capabilities.

## Revision

Build contrastive task examples, choose mixture weights deliberately and distinguish new wording from new task generalization.
