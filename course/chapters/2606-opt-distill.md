{"id": "opt-distill", "p": "ai", "g": "Generative AI", "title": "Distillation", "level": "Advanced", "tags": ["Teach a smaller classifier with a larger model's probability distribution", "Optimization"], "prerequisites": "Logits, temperature, cross-entropy and model training", "related": ["llm-temperature", "gen-crossentropy", "gen-softmax"], "sources": {"Hinton et al. · Distilling the knowledge in a neural network": "https://arxiv.org/abs/1503.02531", "PyTorch · Knowledge distillation tutorial": "https://docs.pytorch.org/tutorials/beginner/knowledge_distillation_tutorial.html"}, "date": "2027-01-01", "module": "Optimization"}

## Teach a smaller classifier with a larger model's probability distribution

A handwritten-symbol classifier labels an image as three. The next most likely class is eight, while the class one has very low probability. A hard label records only the winner. A teacher's distribution can also describe which mistakes are plausible. Knowledge distillation trains a student to reproduce selected aspects of this behavior while often retaining a conventional supervised objective.

## Soften both distributions

Let teacher logits be t and student logits be s. Divide both by a positive temperature T before applying softmax. A larger temperature makes low-probability alternatives more visible. The student receives the teacher distribution as a fixed target. One common objective combines ordinary cross-entropy on true labels with a temperature-scaled KL divergence.

```math
L=(1-\lambda)\operatorname{CE}(s,y)+\lambda T^2 D_{\rm KL}(\operatorname{softmax}(t/T)\parallel\operatorname{softmax}(s/T))
```

KL in this direction weights terms by the teacher's probabilities. At high temperatures the student gradient from the soft comparison often shrinks roughly with the inverse square of T because softmax derivatives and probability differences both shrink. The T squared multiplier helps keep its scale comparable. It does not remove the need to tune the mixing weight.

Teacher and student logits must describe the same classes in the same order for direct comparison. Different language-model tokenizers can make simple token-wise matching invalid. Align their outputs or train on generated sequence examples using the student's vocabulary.

```dot
"Frozen teacher" -> "Soft target at T"
"Student logits" -> "Log probabilities at T"
"Soft target at T" -> "KL term"
"Log probabilities at T" -> "KL term"
"Student logits" -> "Hard label loss"
"KL term" -> "Update student"
"Hard label loss" -> "Update student"
```

## Worked example

Use a fixed table of three-class teacher logits for three independent training examples. A linear student reads one-hot example features. This allows direct inspection of how the student learns the relative probability of the two nonwinning classes. On the first row, class one should finish above class two even though the true label is class zero.

## Implementation

Install NumPy and PyTorch in a virtual environment with `python -m pip install numpy torch`. This exercise runs on CPU.

Save as `opt-distill.py` and run `python opt-distill.py` with Python 3.11 or newer.

```python
import torch
from torch import nn
import torch.nn.functional as F

torch.set_num_threads(1)
teacher = torch.tensor([[5., 3., -1.], [0., 4., 2.], [2., -1., 5.]])
x = torch.eye(3)
y = torch.tensor([0, 1, 2])
student = nn.Linear(3, 3, bias=False)
nn.init.zeros_(student.weight)
opt = torch.optim.SGD(student.parameters(), lr=.5)
T, mix = 3., .8
soft = F.softmax(teacher / T, dim=-1)
for step in range(200):
    logits = student(x)
    log_student = F.log_softmax(logits/T, dim=-1)
    kd = F.kl_div(log_student, soft, reduction="batchmean") * T*T
    loss = mix * kd + (1-mix) * F.cross_entropy(logits, y)
    if step == 0:
        initial = kd.item()
    opt.zero_grad()
    loss.backward()
    opt.step()
with torch.no_grad():
    result = student(x)
    print(result.argmax(-1).tolist())
    print("teacher ordering", bool(result[0, 1] > result[0, 2]))
    assert torch.equal(result.argmax(-1), y)
    assert result[0, 1] > result[0, 2] and kd.item() < initial
    assert teacher.grad is None
```

```text
[0, 1, 2]
teacher ordering True
```

## Reading the result

The first row initially has equal student logits, giving equal probabilities to both incorrect classes. The final ordering distinguishes them. The program passes student log probabilities first and teacher probabilities second to the PyTorch KL operation. Reversing those arguments changes the meaning and may violate the input contract. Batch-mean reduction divides the summed divergence by the example count.

This controlled experiment fits a table. It demonstrates the learning signal, not compression quality on new symbols. In a practical setup run the teacher in evaluation mode without parameter gradients, cache compatible targets when allowed and compare a small student trained with hard labels alone.

## Check inherited mistakes

Teacher confidence can be misplaced. Inspect examples where the teacher conflicts with a trustworthy label. Measure the student's accuracy on underrepresented categories and its latency and memory on the intended device. A student that reproduces errors cheaply may still be unsuitable.

## Interview questions

### Why use ordinary temperature at inference?

The elevated temperature serves the training comparison. For ordinary classification the student logits are usually interpreted at temperature one unless a separate calibration step prescribes another value.

### Can a student outperform its teacher?

It can on some datasets through additional labels, regularization or a different inductive bias. This is an empirical possibility. Evaluate on independent examples instead of assuming the teacher provides a hard ceiling.

### What if only the teacher's final answers are available?

Train on reviewed generated responses as sequence-level demonstrations. This transfers observable behavior without direct access to the teacher's full token distribution.

## Revision

Match class identities, soften teacher and student consistently and combine soft and hard objectives. Compare against an equally sized student without distillation.
