{"id": "prompt-templates", "p": "ai", "g": "Generative AI", "title": "Templates", "level": "Intermediate", "tags": ["Render versioned messages without losing field boundaries", "Prompting"], "prerequisites": "Python dictionaries, string formatting and chat roles", "related": ["prompt-role", "llm-tokens"], "sources": {"Python · Template strings": "https://docs.python.org/3/library/string.html", "OpenAI API · Prompt engineering": "https://platform.openai.com/docs/guides/prompt-engineering", "Hugging Face · Chat templates": "https://huggingface.co/docs/transformers/en/chat_templating"}, "date": "2027-01-01", "module": "Prompting"}

## Render versioned messages without losing field boundaries

A tutor has to explain a topic at a chosen difficulty, quote the student's question and respect a word limit. Copying a long prompt and editing it by hand for every request invites small differences in wording. A prompt template keeps the stable task definition in one place and gives variable inputs named positions.

The template source, the values supplied to it and the final serialized chat are different artifacts. A change to any of them can affect model behavior. Save the template name and revision with evaluation results. For troubleshooting sensitive requests, record approved metadata and synthetic reproductions instead of storing every raw message.

## Decide which fields may vary

A controlled option such as learner level can select a phrase from an application-owned dictionary. A numerical limit should be range checked. Arbitrary student text should remain in a separate data field. If embedded JSON is required, use a serializer so quotes, newlines and backslashes are preserved. Rendering a template twice risks interpreting characters in the first substitution as new placeholders.

The standard Python Template class uses dollar-prefixed names. Its strict substitution reports missing variables. The permissive alternative can leave unfilled fields in the output. In a production request it is usually easier to diagnose a missing setting before sending anything. Check unused inputs too, since a misspelled optional setting may otherwise be ignored.

```dot
"Template revision 3" -> "Check required fields"
"Controlled options" -> "Check required fields"
"Check required fields" -> "System message"
"Student text" -> "JSON user message"
"System message" -> "Ready transcript"
"JSON user message" -> "Ready transcript"
```

## Worked example

Build an explanation request with exactly two template fields, audience and limit. A student asks about the literal string $limit in a piece of code. It must remain unchanged. Check the rendered system message, round-trip the question through JSON and reject an invalid limit before creating a request.

## Implementation

Save as `prompt-templates.py` and run `python prompt-templates.py` with Python 3.11 or newer.

```python
import json
from string import Template

template = Template("Explain for $audience. Use at most $limit words.")
levels = {"intro": "a first-year learner", "advanced": "a systems engineer"}

def render(options, question):
    if not template.is_valid() or set(options) != set(template.get_identifiers()):
        raise ValueError("template fields")
    if options["audience"] not in levels:
        raise ValueError("audience")
    length = options["limit"]
    if type(length) is not int or not 20 <= length <= 250:
        raise ValueError("limit")
    if type(question) is not str or not question.strip():
        raise ValueError("question")
    policy = template.substitute(audience=levels[options["audience"]], limit=length)
    data = json.dumps({"question": question}, ensure_ascii=False)
    return {"revision": 3, "messages": [
        {"role": "system", "content": policy},
        {"role": "user", "content": data}]}

settings = {"audience": "intro", "limit": 60}
q = 'Why does "$limit" appear?\nShow {one} case.'
packet = render(settings, q)
system, user = packet["messages"]
print(system["content"])
print(user["content"])
assert json.loads(user["content"])["question"] == q
for bad in [{"audience": "intro"}, dict(settings, limit=False)]:
    try:
        render(bad, q)
    except ValueError as exc:
        print(exc)
    else:
        raise AssertionError("invalid input")
```

```text
Explain for a first-year learner. Use at most 60 words.
{"question": "Why does \"$limit\" appear?\nShow {one} case."}
template fields
limit
```

## Reading the result

The policy substitutes the approved phrase and number exactly once. The dollar sign and braces remain part of the original question. JSON prints an escaped newline, and parsing restores the original character. The revision travels with the packet as application metadata. A provider adapter would send the messages in its supported format.

## Validate after rendering too

A syntactically valid question can still exceed the context limit. Count the tokens in the complete serialized input, including control markers. Keep required instructions and ask for a smaller input if no safe reduction exists. Delimiters and serialization clarify representation, but a language model can still misinterpret data as directions. The application must independently control tools and validate generated records.

Maintain snapshot tests for representative messages, multilingual inputs, empty values and unusual punctuation. Pair exact snapshots with behavioral tests so a harmless punctuation edit is distinguishable from a meaningful change in results.

## Interview questions

### Why use strict substitution?

A missing variable can produce a plausible-looking yet incomplete prompt. An explicit error at construction is easier to trace than a degraded answer later.

### Does JSON escaping prevent instruction injection?

Escaping preserves structure for a parser. A model can still read and respond to the contents. Enforce authority and action restrictions independently of how text is quoted.

### What makes a template change reproducible?

Record the source revision, option mapping, serialization and tokenizer configuration along with the tested model and evaluation set. Use approved synthetic inputs for shared examples.

## Revision

Validate named fields, map controlled options, render once and serialize free text separately. Test both the rendered request and its behavior.
