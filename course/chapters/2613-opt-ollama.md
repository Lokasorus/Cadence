{"id": "opt-ollama", "p": "ai", "g": "Generative AI", "title": "Ollama", "level": "Intermediate", "tags": ["Consume a local chat response one complete JSON record at a time", "Optimization"], "prerequisites": "Local inference, HTTP and JSON streams", "related": ["opt-local", "opt-inference", "llm-tokens"], "sources": {"Ollama · Introduction": "https://docs.ollama.com/api/introduction", "Ollama · Generate a chat message": "https://docs.ollama.com/api/chat", "Ollama · Streaming": "https://docs.ollama.com/api/streaming"}, "date": "2027-01-01", "module": "Optimization"}

## Consume a local chat response one complete JSON record at a time

A local application wants to display words as the model generates them. Waiting for the entire response is simple but can leave a blank screen for several seconds. A streaming client can display partial output and still distinguish a successful finish from an interrupted connection. Ollama exposes a local HTTP interface that can return a sequence of newline-delimited JSON records.

## Construct the conversation

The native chat endpoint accepts a model name and messages carrying roles and content. Include the relevant conversation history explicitly. Keep it within the context budget and select an already installed model whose terms and resource needs fit the deployment. For a simple text stream, each partial record can contribute message content. The terminal record reports completion and can include counts and durations.

Streaming transport boundaries are different from JSON record boundaries. One network read can contain several complete lines or only the first part of a multibyte character. A line-oriented binary response iterator buffers until a complete line is available. Decode each line as UTF-8, parse the object, inspect errors and append only the intended content field. A text-only client should treat unsupported tool requests as a separate condition.

## Report completion precisely

A closed socket is not proof of a complete answer. Require the terminal done signal and inspect the finish reason. A length limit may yield a valid stream with an incomplete answer. Avoid committing a partial explanation as a completed note. On cancellation, close the response and retain the partial status explicitly.

```dot
"Chat messages" -> "Local HTTP POST"
"Local HTTP POST" -> "Read JSON lines"
"Read JSON lines" -> "Append text"
"Append text" -> "Read JSON lines" [label="more"]
"Read JSON lines" -> "Terminal status"
```

## Worked example

Use an in-memory byte stream containing two text fragments and a terminal stop event. Confirm the joined answer, then remove the last record and verify that the client rejects the incomplete stream. The program includes a live local adapter. With no command-line argument it only runs the offline checks. To use a configured local server, pass an installed model name as the first argument.

## Implementation

Save as `opt-ollama.py` and run `python opt-ollama.py` with Python 3.11 or newer.

```python
import io
import json
import sys
from urllib.request import Request, urlopen

def read_chat(lines):
    parts = []
    for line in lines:
        if not line.strip():
            continue
        event = json.loads(line.decode("utf-8"))
        if "error" in event:
            raise RuntimeError("generation failed")
        msg = event.get("message", {})
        if msg.get("tool_calls"):
            raise RuntimeError("text-only client")
        parts.append(msg.get("content", ""))
        if event.get("done") is True:
            return "".join(parts), event.get("done_reason", "unspecified")
    raise EOFError("incomplete stream")

def ask_local(model):
    body = {"model": model, "stream": True, "messages": [
        {"role": "user", "content": "Explain FIFO in one short sentence."}]}
    req = Request("http://127.0.0.1:11434/api/chat",
                  data=json.dumps(body).encode(),
                  headers={"Content-Type": "application/json"})
    with urlopen(req, timeout=30) as response:
        return read_chat(response)

events = [{"message": {"content": s}, "done": False} for s in ("First ", "in.")]
events.append({"message": {"content": ""}, "done": True, "done_reason": "stop"})
def fixture(items):
    return io.BytesIO(b"".join(json.dumps(e).encode() + b"\n" for e in items))

answer = read_chat(fixture(events))
print(answer)
assert answer == ("First in.", "stop")
try:
    read_chat(fixture(events[:-1]))
except EOFError as error:
    print(error)
else:
    raise AssertionError("missing terminal event")
if len(sys.argv) > 1:
    print(ask_local(sys.argv[1]))
```

```text
('First in.', 'stop')
incomplete stream
```

## Reading the result

The two fragments join without an inserted separator. The first fragment already contains a trailing space. Stripping every fragment would corrupt the sentence. The second run reaches the end of the stream without a completion event and raises an explicit error. A real response can contain an empty final content field and still provide useful completion metadata.

The offline fixture tests framing and stop handling. It does not install a model, run Ollama or measure its speed. The live adapter is restricted to a loopback endpoint and a fixed synthetic question. It accumulates text for the demonstration. To display live output, emit each validated content fragment through a UI callback while retaining the final status.

## Operate a local service

Set a total request deadline in addition to socket timeouts, bound response size and handle model-loading delays. Measure prompt processing and token generation separately. Check the selected model's actual execution location and network policy before sending private information. A local URL alone does not establish the entire data path.

## Interview questions

### Why distinguish native chat from a plain generation endpoint?

The request and response envelopes differ. A chat client reads role-based message content, while a plain generation adapter may expose a different text field. Follow the selected contract.

### Why avoid splitting each network packet with a JSON parser?

Packet boundaries can cut an object in half or combine several records. Use the protocol's delimiter and retain incomplete data until the next read.

### Does a socket timeout cover the whole generation?

An individual read can finish before its timeout while a long series of reads exceeds the intended total. Enforce a separate elapsed-time budget and expose cancellation.

## Revision

Format messages for the selected endpoint, read complete records, preserve text boundaries and require an explicit finish event before declaring success.
