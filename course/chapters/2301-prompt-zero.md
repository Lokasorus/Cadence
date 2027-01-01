{"id": "prompt-zero", "p": "ai", "g": "Generative AI", "title": "Zero shot", "level": "Beginner", "tags": ["Specify a classification task without demonstrations", "Prompting"], "prerequisites": "Instruction following, categorical labels and simple tests", "related": ["llm-instruction", "llm-evaluation"], "sources": {"Wei et al. · Finetuned language models are zero-shot learners": "https://arxiv.org/abs/2109.01652", "OpenAI API · Prompt engineering": "https://platform.openai.com/docs/guides/prompt-engineering", "OpenAI API · Evaluation best practices": "https://platform.openai.com/docs/guides/evaluation-best-practices"}, "date": "2027-01-01", "module": "Prompting"}

## Specify a classification task without demonstrations

A study assistant receives short messages and must route each one to the right screen. A request to explain recursion belongs in Study. A request to move a revision block belongs in Planner. Some messages contain both intents. If a prompt merely asks for the best category, two reasonable readers can choose different answers to the same mixed request.

Zero-shot prompting provides task instructions without worked input-output demonstrations for the task in that request. The model still draws on pretraining and instruction tuning. Label definitions, constraints and the current input all belong in a zero-shot request. Giving the model a solved example would change the experiment.

## Write an operational decision rule

Define the unit of input as one message. State each allowed label and the smallest distinction that separates it from its neighbor. The subject of a message is different from its requested action. A learner asking to schedule graph revision has a graph-related subject but a scheduling intent. Give equal attention to ambiguity, missing information and multiple actions.

Use a restricted output contract that the application can validate. Place the instructions in a stable message and the actual data in a separate user message. This helps keep the task legible. The application still decides whether an output is admissible. A route label alone must never cause a calendar change.

```dot
"Fixed routing policy" -> "Unsolved request"
"One learner message" -> "Unsolved request"
"Unsolved request" -> "Candidate label"
"Candidate label" -> "Validate exactly"
"Validate exactly" -> "Route or review"
```

## Worked example

Evaluate four messages. Two have a single intent, one is mixed and one lacks a clear action. Construct each request without any demonstration or answer key. Use a fixed set of candidate responses so the grading code is runnable even without a model. Include one valid but wrong label and one response with extra prose.

## Implementation

Save as `prompt-zero.py` and run `python prompt-zero.py` with Python 3.11 or newer.

```python
policy = (
    "Classify the requested action in one message. "
    "STUDY means explain or teach a concept. "
    "PLAN means request a scheduling change. "
    "REVIEW means unclear, multiple actions or neither. "
    "Return exactly one uppercase label and nothing else."
)
labels = {"STUDY", "PLAN", "REVIEW"}

def request(text):
    return [{"role": "system", "content": policy},
            {"role": "user", "content": text}]

cases = [("Explain recursion", "STUDY"),
         ("Move graph revision to Friday", "PLAN"),
         ("Teach heaps and schedule practice", "REVIEW"),
         ("Tomorrow?", "REVIEW")]
responses = ["STUDY", "STUDY", "REVIEW", "REVIEW because unclear"]
valid = correct = 0
for (text, expected), raw in zip(cases, responses, strict=True):
    messages = request(text)
    assert len(messages) == 2 and messages[-1]["content"] == text
    answer = raw.strip()
    valid += answer in labels
    correct += answer == expected
    print(answer if answer in labels else "invalid", answer == expected)
print("valid", valid, "correct", correct)
assert (valid, correct) == (3, 2)
```

```text
STUDY True
STUDY False
REVIEW True
invalid False
valid 3 correct 2
```

## Reading the result

The first and third outputs satisfy both checks. The second is well formed but picks the subject instead of the action. The final response includes the intended label yet fails the exact interface contract. Stripping arbitrary words until a known label appears could accidentally accept an explanation containing several labels.

## Establish a baseline before adding examples

Replace the fixture responses with collected model replies to the exact messages. Hold the model, test set, sampling settings and parser constant. Record the per-class confusion matrix, abstention rate and cost. Use development failures to revise the wording. Preserve independent test prompts so the final measurement reflects new requests.

A zero-shot baseline has low prompt overhead. When tricky cases require long explanations of the boundary, a short set of demonstrations may be cheaper and clearer. Compare the two on identical cases. The fixture score above measures the evaluator on chosen inputs and is not a benchmark for a model.

## Interview questions

### Can a zero-shot prompt include label definitions?

Yes. Definitions explain what the outputs mean. A demonstration would pair a concrete task input with its expected response.

### Why include an explicit review label?

It supplies an allowed response when the policy cannot confidently assign a unique route. Monitor unnecessary review requests so abstention does not become an easy way to avoid difficult cases.

### What would you inspect first after poor results?

Check annotation consistency, ambiguous boundaries and the exact serialized request. A disagreement caused by an underspecified policy needs a policy decision before prompt tuning.

## Revision

Define the action, boundary cases and allowed response. Keep test labels out of the prompt and measure format compliance separately from correctness.
