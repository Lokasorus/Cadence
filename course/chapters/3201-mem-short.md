{"id": "mem-short", "p": "ai", "g": "Agentic AI", "title": "Short term", "level": "Beginner", "tags": ["Keep recent context inside the correct conversation", "Memory"], "prerequisites": "Conversation roles, dictionaries and loops", "related": ["project-chatbot", "agent-observation", "tool-calling"], "sources": {"LangChain · Short-term memory": "https://docs.langchain.com/oss/python/langchain/short-term-memory", "LangGraph · Memory": "https://docs.langchain.com/oss/python/langgraph/add-memory", "Python · Collection types": "https://docs.python.org/3/library/collections.html"}, "date": "2027-01-01", "module": "Memory"}

## Keep recent context inside the correct conversation

A learner asks a tutor for an example of a queue, then asks “Can you show another one?” The follow-up is meaningful because of the local conversation. A different chat about stacks should give the same words a different meaning. Short-term memory carries recent task context from one step to the next within a thread.

The term short describes the scope of use. A workflow can persist short-term conversation state in a database and resume it tomorrow. A long-lived process can also forget that state immediately when the thread is closed. Decide how a thread is identified, what belongs to it, how much to include in the next prompt and when to delete it.

## Keep related messages together

An exchange can include a user question, an assistant's tool request, the corresponding tool result and a final answer. Keeping only the last few individual messages might leave a result without the request that explains it. Treat a completed exchange as the unit of eviction. Track incomplete operations separately so a retry does not masquerade as a second completed turn.

A thread can have a stored history longer than its prompt allowance. The following example keeps a small number of exchanges and selects a smaller suffix by estimated word cost. It assumes each call ID is unique within an exchange. A production application should use its provider's exact message requirements and token accounting.

```dot
"Owner and thread" -> "Recent exchanges"
"Recent exchanges" -> "Validate call pairs"
"Validate call pairs" -> "Select whole suffix"
"Select whole suffix" -> "Prompt context"
"Current question" -> "Prompt context"
```

## Worked example

Keep at most three completed turns per conversation. Add a four-message exchange about queues and a plain follow-up. Try two history budgets. The smaller one should keep the follow-up intact and omit the entire tool exchange. Verify that another learner with the same thread label sees nothing.

## Implementation

Save as `mem-short.py` and run `python mem-short.py` with Python 3.11 or newer.

```python
from collections import defaultdict, deque
from dataclasses import dataclass

@dataclass(frozen=True)
class Message:
    role: str
    text: str
    call: str = ""

threads = defaultdict(lambda: deque(maxlen=3))

def append(owner, thread, messages):
    if len(messages) < 2 or messages[0].role != "user" or messages[-1].role != "answer":
        raise ValueError("incomplete turn")
    pending, used = set(), set()
    for m in messages[1:-1]:
        if m.role == "request" and m.call and m.call not in used:
            used.add(m.call)
            pending.add(m.call)
        elif m.role == "result" and m.call in pending:
            pending.remove(m.call)
        else:
            raise ValueError("unmatched message")
    if pending:
        raise ValueError("unfinished operation")
    threads[owner, thread].append(tuple(messages))

def recent(owner, thread, allowance):
    keep = []
    for turn in reversed(threads.get((owner, thread), ())):
        cost = sum(1 + len(m.text.split()) for m in turn)
        if cost > allowance:
            break
        keep.append(turn)
        allowance -= cost
    return [m.role for turn in reversed(keep) for m in turn]

append("A", "main", [Message("user", "Queue?"), Message("request", "lookup", "c1"),
                     Message("result", "FIFO", "c1"), Message("answer", "First in first out")])
append("A", "main", [Message("user", "Example?"), Message("answer", "Checkout line")])
print(recent("A", "main", 16))
print(recent("A", "main", 15))
print(recent("B", "main", 16))
try:
    append("A", "main", [Message("user", "Help"), Message("result", "FIFO", "orphan"),
                         Message("answer", "OK")])
except ValueError as error:
    print(error)
assert len(threads["A", "main"]) == 2
```

```text
['user', 'request', 'result', 'answer', 'user', 'answer']
['user', 'answer']
[]
unmatched message
```

## Reading the result

The first exchange costs eleven units. The follow-up costs five. Sixteen units fit both turns exactly. Removing just one unit leaves room for only the follow-up because the request and result belong to a single unit of history. A request without a result and an orphan result both fail validation before storage.

The suffix can still be semantically incomplete. A short follow-up might depend on an earlier topic that was trimmed. Retain a compact, verified task summary or ask for clarification when the antecedent is missing. A fixed turn count also fails to bound memory when a single turn contains a large document. Set message size and retention limits as well.

## Plan for concurrency

Two clients may append to the same thread at once. Use a durable thread revision and unique turn IDs to distinguish retries from genuinely new messages. The in-memory deque handles only local ordering. The cost of selecting context is proportional to the messages examined and the work of estimating their size.

## Interview questions

### How is short-term memory different from a context window?

The thread state is what the application remembers. The window limits what fits in one model request. An application may choose a subset for each call.

### Why avoid a global recent-message list?

A shared list can combine different users or unrelated tasks. Partition by trusted account and thread identity before adding or retrieving messages.

### Should an interrupted response enter the ordinary history?

Record the interruption separately so it can be retried or inspected. Include it in future context only under an explicit policy for partial information.

## Revision

Keep exchanges scoped to one thread, validate linked messages and trim at meaningful boundaries. Distinguish stored state from the portion used by a model call.
