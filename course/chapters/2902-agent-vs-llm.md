{"id": "agent-vs-llm", "p": "ai", "g": "Agentic AI", "title": "LLMs versus agents", "level": "Beginner", "tags": ["Separate model predictions from application behavior", "Foundations"], "prerequisites": "Chat messages, function calls and basic state", "related": ["agent-intro", "llm-function", "project-chatbot"], "sources": {"Anthropic · Building effective agents": "https://www.anthropic.com/engineering/building-effective-agents", "LangChain · Agents": "https://docs.langchain.com/oss/python/langchain/agents", "OpenAI Agents SDK · Running agents": "https://openai.github.io/openai-agents-python/running_agents/"}, "date": "2027-01-01", "module": "Foundations"}

## Separate model predictions from application behavior

A learner asks “Which lesson should I resume?” A language model can propose a reasonable subject based on the message. The actual answer depends on progress stored by the application. The model needs that evidence in its context, or the surrounding application must obtain it before answering.

At inference time a language model consumes a token sequence and produces a distribution over possible next tokens. An interface can turn these predictions into text or a structured tool request. Tool selection is still a proposed operation. The application controls whether a call is valid, which records it can read and how the result returns to the model.

## Locate the decision boundary

A single-call application can load the current lesson itself and ask a model to explain it. This is often ideal when the lookup is known in advance. A more open request such as “help me pick up where I left off, or suggest something if I have finished” may require a choice after viewing progress. An agent runtime can present callable operations, interpret the model's next decision and repeat until a final response or limit.

The distinction matters when diagnosing a bad answer. The model may choose the wrong tool, the runtime may supply the wrong record, or the UI may display an earlier turn. Recording the selected operation, its outcome and the final evidence helps isolate those causes.

```dot
"User message" -> "Model decision"
"Model decision" -> "Final response"
"Model decision" -> "Requested operation"
"Requested operation" -> "Runtime validation"
"Runtime validation" -> "Scoped lookup"
"Scoped lookup" -> "Model decision"
```

## Worked example

Use a scripted decision function so the control flow is reproducible. A call without evidence returns a request to read progress. The runtime then looks up the current reader, feeds the observation back and verifies that the proposed answer matches the stored lesson. Run the same question for two readers.

## Implementation

Save as `agent-vs-llm.py` and run `python agent-vs-llm.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Decision:
    kind: str
    value: str

def model(question, observations):
    if question != "Resume?":
        return Decision("answer", "Please specify a lesson")
    if not observations:
        return Decision("tool", "progress")
    return Decision("answer", observations[-1] or "Choose a new topic")

progress = {"A": "Graphs", "B": "Transactions", "C": None}

def run(reader, question, decide):
    seen = []
    for _ in range(3):
        step = decide(question, tuple(seen))
        if step.kind == "answer":
            if question == "Resume?":
                if not seen or step.value != (seen[-1] or "Choose a new topic"):
                    return "Unverified answer"
            return step.value
        if step != Decision("tool", "progress") or seen:
            return "Unsupported request"
        seen.append(progress[reader])
    return "Decision limit"

print(model("Resume?", ()))
for who in progress:
    print(who, run(who, "Resume?", model))
assert run("A", "Resume?", lambda *_: Decision("answer", "Trees")) == "Unverified answer"
assert run("A", "Resume?", lambda *_: Decision("tool", "progress")) == "Unsupported request"
```

```text
Decision(kind='tool', value='progress')
A Graphs
B Transactions
C Choose a new topic
```

## Reading the result

The first printed object is a proposed tool request. At that point the progress dictionary has not been consulted. The runtime supplies the current identity, checks the operation and reads the corresponding row. The second decision now has enough evidence. A stored empty value counts as a completed lookup, so reader C receives the start-new-topic suggestion.

The scripted function models an interface that could be implemented by a tool-capable model. Actual providers may require specific call IDs and message roles. A production adapter should preserve those identifiers, parse arguments and distinguish a completed lookup with no result from a failed lookup. Treating a service error as “no history” can mislead the learner.

## Compare the costs

The ordinary success path uses two decisions and one read. If the only valid question is resume, a direct lookup followed by a formatted string is cheaper. Flexible model selection becomes useful as the request space grows. Evaluate the gain using task completion, calls, latency and unsupported answers on representative requests.

## Interview questions

### Can a model remember progress from a previous session?

An application can supply stored history or use managed conversation state. Current progress should still come from the authoritative record, especially after another device changes it.

### Who should supply the reader identity?

The hosting application should derive it from the current account and check access. The model can choose a permitted operation without specifying the owner.

### How do you find out whether the model or the runtime failed?

Replay the same proposed decision against a known fixture. Then present the recorded observation to the decision component and check the resulting answer separately.

## Revision

A model proposes a response or an operation. The runtime checks and executes the operation, returns evidence and enforces stopping. Use the simplest arrangement that meets the goal.
