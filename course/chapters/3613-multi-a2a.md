{"id": "multi-a2a", "p": "ai", "g": "Agentic AI", "title": "A2A", "level": "Advanced", "tags": ["Follow an Agent2Agent task across a clarification", "Multi-agent"], "prerequisites": "Asynchronous jobs and structured messages", "related": ["multi-communication", "mcp-architecture", "multi-coordination"], "sources": {"A2A Protocol · Specification": "https://a2a-protocol.org/latest/specification/", "A2A Protocol · Life of a task": "https://a2a-protocol.org/latest/topics/life-of-a-task/", "A2A Protocol · Core concepts": "https://a2a-protocol.org/latest/topics/key-concepts/"}, "date": "2027-01-01", "module": "Multi-agent"}

## Follow an Agent2Agent task across a clarification

A travel coordinator delegates itinerary research to a separately operated agent. The specialist needs a departure city before it can prepare the result. Returning a generic error would force the coordinator to abandon the existing assignment. Agent2Agent, commonly abbreviated A2A, defines messages and task state so the participants can continue work across that pause.

An Agent Card describes a remote agent's interfaces, capabilities and skills. Check compatibility and trust before sending data. A message carries parts such as text or structured data. A service can respond with a message directly or create a task for work with a lifecycle. A task can produce artifacts, which carry the actual deliverables.

## Keep three identities straight

A context groups related interactions. A task identifies a specific piece of work inside that context. A message has its own identity so a clarification can be distinguished from the initial request. Preserve the task and context identifiers when responding to an input request, and create a fresh ID for the new message.

A successful HTTP exchange can carry a task that still needs input. Interpret the task status before marking the user request complete. Terminal outcomes include completion, failure, cancellation and rejection. Further work after a terminal outcome belongs in a new task.

```dot
"send request" -> "working"
"working" -> "input required"
"input required" -> "same task, new message"
"same task, new message" -> "completed"
"completed" -> "read artifact"
```

## Worked example

This local client interprets a subset of A2A JSON task snapshots. It handles a request for additional input, emits a correlated message and then reads a final text artifact. The fixture represents ordinary application data. It omits network transport, authentication and discovery, which require a configured peer.

## Implementation

Save as `multi-a2a.py` and run `python multi-a2a.py` with Python 3.11 or newer.

```python
import json

def advance(task, expected, answer=None):
    if (task["contextId"], task["id"]) != expected:
        raise ValueError("wrong task")
    status = task["status"]["state"]
    if status == "TASK_STATE_INPUT_REQUIRED":
        if not answer:
            return "ask", task["status"]["message"]["parts"][0]["text"]
        return "send", {"role":"ROLE_USER", "messageId":"msg-2",
                        "contextId":expected[0], "taskId":expected[1],
                        "parts":[{"text":answer}]}
    if status == "TASK_STATE_COMPLETED":
        texts = [part["text"] for item in task.get("artifacts", [])
                 for part in item["parts"] if "text" in part]
        return ("done", texts) if texts else ("review", [])
    if status in {"TASK_STATE_SUBMITTED", "TASK_STATE_WORKING"}:
        return "wait", None
    return "stop", status

key = ("trip-1", "research-7")
task = {"contextId":key[0], "id":key[1],
        "status":{"state":"TASK_STATE_INPUT_REQUIRED",
                  "message":{"role":"ROLE_AGENT","messageId":"ask-1",
                             "parts":[{"text":"Departure city?"}]}}}
print(advance(task, key))
action, reply = advance(task, key, "Delhi")
assert action == "send" and reply["taskId"] == task["id"]
print(json.dumps(reply, sort_keys=True))
end = dict(task, status={"state":"TASK_STATE_COMPLETED"},
           artifacts=[{"artifactId":"plan-1","parts":[{"text":"Plan A"}]}])
assert advance(end, key) == ("done", ["Plan A"])
print(advance(end, key))
assert advance(dict(end, artifacts=[]), key)[0] == "review"
```

```text
('ask', 'Departure city?')
{"contextId": "trip-1", "messageId": "msg-2", "parts": [{"text": "Delhi"}], "role": "ROLE_USER", "taskId": "research-7"}
('done', ['Plan A'])
```

## Reading the result

The client prompts for input before constructing a response. Completion without a text artifact triggers local review because this assignment requires text. Other applications may legitimately expect files or structured parts. Validate media types and handle unsupported results deliberately.

Use unique message IDs in production. The fixed value represents a single clarification. Bound polling by a deadline or use supported streaming or notification modes. Treat authorization-required status separately from normal clarification and use a trusted authentication flow. Do not send credentials as conversational text.

## Interview questions

### How does A2A relate to MCP?

A2A supports collaboration with a remote agent that controls its own task lifecycle. MCP exposes capabilities such as tools and resources. A remote specialist can itself use MCP internally.

### Does an Agent Card establish permission to delegate?

It advertises capabilities. The client still needs endpoint trust, appropriate authentication and permission to share the proposed data.

### Why check for an artifact after completion?

The remote lifecycle and the local acceptance criteria can differ. Validate the expected deliverable before using it.

## Revision

Track context, task and message separately. Resume interrupted work with correlated input and validate artifacts against the assignment.
