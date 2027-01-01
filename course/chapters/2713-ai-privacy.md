{"id": "ai-privacy", "p": "ai", "g": "Generative AI", "title": "Privacy", "level": "Intermediate", "tags": ["Minimize data separately for prompts, logs and stored history", "Production"], "prerequisites": "Data flow diagrams, structured events and access scope", "related": ["ai-observability", "prompt-defense", "ai-guardrails"], "sources": {"NIST · Privacy Framework": "https://www.nist.gov/privacy-framework", "OpenTelemetry · Handling sensitive data": "https://opentelemetry.io/docs/security/handling-sensitive-data/", "NIST · Generative artificial intelligence profile": "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence"}, "date": "2027-01-01", "module": "Production"}

## Minimize data separately for prompts, logs and stored history

A student asks for a shorter explanation of a paragraph. The application already holds the student's name, course list, calendar and previous notes. Sending the entire profile to a model would provide little value for the rewrite. Logging the full request would create an additional copy with its own readers, retention period and deletion requirements.

## Follow the data through the system

List what the application reads, what is sent to each processor and what remains afterward. Consider prompt builders, retrievers, traces, crash reports, response caches, analytics and backups. A field excluded from the model request can still appear in an exception message. An embedding can encode information about its source and deserves an access and retention policy too.

For each destination define its purpose and an allowlist of necessary fields. Keep user-visible history separate from operational telemetry. A quality investigation may require explicit access to a small reviewed sample. Ordinary latency monitoring usually needs durations, sizes and coarse status codes. Avoid using account identifiers as metric labels.

## Identify what the policy cannot promise

Dropping a name field does not anonymize a paragraph that contains identifying details. Replacing an identifier with a stable pseudonym still allows events to be linked. A local inference process can send telemetry or store transcripts. Inspect actual data paths, provider terms, deployment settings and organizational obligations for the application in question.

```dot
"Selected passage" -> "Model request"
"Selected passage" -> "Optional history"
"Request outcome" -> "Coarse metrics"
"Account profile" -> "Application only"
"Optional history" -> "Expiry and deletion"
```

## Worked example

A rewritten passage needs only the selected text and requested reading level. The telemetry event uses a task category, a character-count band and an outcome code. The user can separately opt into local history. Test that adding a new profile field cannot accidentally place it in the model packet or diagnostic event.

## Implementation

Save as `ai-privacy.py` and run `python ai-privacy.py` with Python 3.11 or newer.

```python
import json

def prepare(record):
    level = record["level"]
    if level not in {"intro", "advanced"}:
        raise ValueError("level")
    text = record["selection"]
    if type(text) is not str or not text.strip():
        raise ValueError("selection")
    packet = {"task": "simplify", "level": level, "text": text}
    event = {"task": "simplify", "size": "short" if len(text) <= 200 else "long"}
    return packet, event

def complete(event, outcome):
    if outcome not in {"ok", "timeout", "review"}:
        outcome = "other"
    return {"task": event["task"], "size": event["size"], "outcome": outcome}

record = {"name": "Demo Student", "calendar": "private meeting",
          "selection": "A queue removes the oldest item.", "level": "intro",
          "save_history": False, "new_profile_field": "synthetic-marker"}
packet, event = prepare(record)
log = complete(event, "ok")
history = [packet.copy()] if record["save_history"] is True else []
print(sorted(packet), log, len(history))
assert set(log) == {"task", "size", "outcome"}
assert record["selection"] not in json.dumps(log)
for field in ["name", "calendar", "new_profile_field"]:
    assert record[field] not in json.dumps([packet, log])
assert complete(event, "raw error details")["outcome"] == "other"
```

```text
['level', 'task', 'text'] {'task': 'simplify', 'size': 'short', 'outcome': 'ok'} 0
```

## Reading the result

The model packet contains the selection because rewriting requires it. The operational event contains only a size band and controlled categories. An arbitrary error string becomes other. The history remains empty because the sample setting is false. Constructing each output explicitly prevents a newly added input field from being copied by default.

The program demonstrates field minimization under synthetic inputs. It provides no automated guarantee about private details inside free text. A real workflow may require user review, local processing, content removal or declining to process particular material. Apply the relevant organizational policy before disclosure.

## Verify retention behavior

Set retention periods and deletion owners for source records, vector indexes, cached responses and backups. Test a synthetic deletion end to end, including stale index generations and secondary storage. Verify access after membership changes. Restrict diagnostic exports and check sampling settings. Data that never enters an unnecessary destination requires no later cleanup there.

## Interview questions

### Why avoid logging complete prompts during ordinary debugging?

They can contain personal or confidential material unrelated to the fault. Record a request reference and minimal failure categories, and reproduce with synthetic text where possible.

### Can an embedding be treated as anonymous automatically?

No. It is derived from potentially sensitive material and can reveal relationships or similarities. Apply appropriate scope, retention and deletion rules to the vector and its metadata.

### What does an allowlist protect against?

It stops an unreviewed new field from flowing through a broad object copy. It cannot guarantee that the contents of a permitted field are appropriate for the destination.

## Revision

Map every destination, send only the fields needed there and separate optional history from telemetry. Test new fields, failures, access changes and deletion.
