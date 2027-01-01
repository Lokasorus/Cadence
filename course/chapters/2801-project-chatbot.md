{"id": "project-chatbot", "p": "ai", "g": "Generative AI", "title": "Chatbot", "level": "Intermediate", "tags": ["Build a tutor that remembers the right conversation", "Projects"], "prerequisites": "Chat roles, context windows and Python functions", "related": ["opt-ollama", "llm-window", "ai-api"], "sources": {"LangChain · Short-term memory": "https://docs.langchain.com/oss/python/langchain/short-term-memory", "Ollama · Generate a chat message": "https://docs.ollama.com/api/chat"}, "date": "2027-01-01", "module": "Projects"}

## Build a tutor that remembers the right conversation

A learner asks for a definition of a queue. Their next message is just “Example?” The correct answer depends on which earlier exchange the server sends along. Another learner may have been discussing a stack. One global list of messages can produce an accurate answer for the wrong person, and expose private text in the process.

A conversational application has two distinct jobs. It stores a reliable record of turns, and builds a compact view of that record for one inference. An inference call receives an ordered sequence of messages. The system role states the tutor's task, user messages represent questions and assistant messages hold completed replies. The interface may render an answer incrementally while storage waits for a complete turn.

## Decide what survives trimming

Keep the system instruction and current request. Reserve room for the answer before selecting history. Walk the earlier turns backwards in pairs and keep the longest contiguous suffix that fits. Restore chronological order before generation. Dropping only the most recent question while keeping its answer can change the meaning of a later pronoun.

The exercise uses word counts plus a fixed allowance per message. Real models tokenize punctuation and whitespace differently and often add delimiters through a chat template. Measure the fully rendered request with the matching tokenizer in a deployed system. If even the current question cannot fit, tell the learner to shorten it. Silently discarding its beginning could reverse an instruction.

```dot
"Owner and thread" -> "Load turns"
"Load turns" -> "Fit complete pairs"
"New question" -> "Fit complete pairs"
"Fit complete pairs" -> "Tutor"
"Tutor" -> "Commit full reply" [label="success"]
"Tutor" -> "Keep old turns" [label="failure"]
```

## Worked example

Build a small tutor with an offline responder and an optional local Ollama adapter. The two users share a thread name but have different identities. Both ask for examples. The test also checks what happens when an answer fails, and when a follow-up fits without its antecedent. Only the offline branch runs by default.

## Implementation

Save as `project-chatbot.py` and run `python project-chatbot.py` with Python 3.11 or newer.

```python
from collections import defaultdict
import json
from urllib.request import Request, urlopen

history = defaultdict(list)
system = {"role": "system", "content": "Teach queues and stacks briefly."}

def cost(msg):
    return 2 + len(msg["content"].split())

def context(turns, text, limit):
    current = {"role": "user", "content": text}
    room = limit - 8 - cost(system) - cost(current)
    if room < 0:
        raise ValueError("shorten question")
    keep = []
    for pair in reversed(turns):
        size = sum(map(cost, pair))
        if size > room:
            break
        keep.append(pair)
        room -= size
    return [system] + [m for p in reversed(keep) for m in p] + [current]

def offline(messages):
    for m in reversed(messages):
        if m["role"] != "user":
            continue
        topic = m["content"].lower()
        follow = messages[-1]["content"] == "Example?"
        if topic == "queue":
            return "A checkout line." if follow else "First in, first out."
        if topic == "stack":
            return "A pile of plates." if follow else "Last in, first out."
    return "Which topic?"

def local(messages, model):
    body = json.dumps(dict(model=model, messages=messages, stream=False)).encode()
    request = Request("http://127.0.0.1:11434/api/chat", data=body,
                      headers={"Content-Type": "application/json"})
    with urlopen(request, timeout=30) as r:
        result = json.load(r)
    if not result.get("done"):
        raise ValueError("incomplete reply")
    return result["message"]["content"]

def ask(owner, thread, text, respond=offline, limit=32):
    turns = history[owner, thread]
    prompt = context(turns, text, limit)
    reply = respond(prompt).strip()
    if not reply:
        raise ValueError("empty reply")
    turns.append((prompt[-1], {"role": "assistant", "content": reply}))
    return reply

for user, concept in [("A", "queue"), ("B", "stack")]:
    print(ask(user, "lesson", concept))
assert ask("A", "lesson", "Example?") == "A checkout line."
print(ask("B", "lesson", "Example?"))
print(ask("A", "lesson", "Example?", limit=18))
try:
    ask("B", "lesson", "retry", lambda _: "")
except ValueError:
    assert len(history["B", "lesson"]) == 2
```

```text
First in, first out.
Last in, first out.
A pile of plates.
Which topic?
```

## Reading the result

The first two prompts need seven units for the system message, three for the question and eight reserved for the answer. With 32 units, the next request can include the previous nine-unit pair. With 18 it has no spare room. The tutor asks for clarification even though the original turn is still stored. The short budget changes what the responder sees without destroying the record.

To try a local model, start Ollama with an installed chat model and pass `respond=lambda messages: local(messages, name)` with `name` set to its installed identifier. Use a fresh thread and a real token budget for this experiment. The offline responder is an executable reference for conversation handling. Its vocabulary intentionally covers just two subjects.

## From a single process to a service

Derive ownership from the signed-in account. Assign each incoming turn a request ID and persist the pair with an expected thread version. Two concurrent questions can otherwise read the same state and append conflicting replies. Set a retention period for history, expose deletion and distinguish generation latency from time spent loading the conversation. Track clarification quality on ambiguous follow-ups alongside answer accuracy.

## Interview questions

### Why keep more messages than the model can read?

Older turns support the history view and can be searched again with permission. The inference window is a temporary projection of that history.

### Should a failed stream count as a completed reply?

A partial answer may omit a final qualification. Mark it interrupted in the interface and exclude it from completed pairs until a retry succeeds.

### How would you test summary drift?

Construct long conversations with corrections to earlier statements. After compression, check whether the latest correction survives, and verify that information belonging to another thread never appears.

## Revision

Separate durable history from inference context. Select intact turns within the request budget, keep users isolated and commit only completed responses.
