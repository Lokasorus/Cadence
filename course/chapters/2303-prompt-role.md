{"id": "prompt-role", "p": "ai", "g": "Generative AI", "title": "Role prompting", "level": "Beginner", "tags": ["Describe the reader and the job, then test the result", "Prompting"], "prerequisites": "Message roles, zero-shot requests and evaluation", "related": ["prompt-zero", "llm-instruction", "llm-hallucinations"], "sources": {"Zheng et al. · When a helpful assistant is not really helpful": "https://arxiv.org/abs/2311.10054", "OpenAI API · Prompt engineering": "https://platform.openai.com/docs/guides/prompt-engineering", "Hugging Face · Chat templates": "https://huggingface.co/docs/transformers/en/chat_templating"}, "date": "2027-01-01", "module": "Prompting"}

## Describe the reader and the job, then test the result

A beginner asks why a queue behaves differently from a stack. A tutor should explain the order of removal and use a small trace. An interviewer may ask the learner to predict the next removal and explain why. Both can work from the same facts. The assigned role is useful when it changes a concrete communication choice.

Role prompting describes a point of view, task or audience in the instructions. A protocol message role such as user or assistant identifies the origin of a turn in a serialized conversation. These two uses of role are easy to confuse. Calling a model a database administrator in prose does not grant it database access. Permissions remain the responsibility of the host application.

## Convert the role into observable behavior

A request such as act as a brilliant teacher leaves the intended difficulty, terminology and length unclear. Specify the learner's background, what the response should accomplish, what facts it can rely on and what a good answer includes. If a short explanation is required, set a suitable length limit. If the learner should solve the exercise independently, say which part of the solution to withhold.

A persona can influence style without improving correctness. Compare a task-only prompt with the same task plus a persona. Keep the task constraints constant when measuring the contribution of the role label. A second experiment can compare different output requirements for different audiences.

```dot
"Shared queue facts" -> "Tutor contract"
"Shared queue facts" -> "Interviewer contract"
"Tutor contract" -> "Trace with answer"
"Interviewer contract" -> "Question without answer"
"Trace with answer" -> "Audience checks"
"Question without answer" -> "Audience checks"
```

## Worked example

Supply the same trace to two audiences. A tutor must state that A leaves first and explain why. The interviewer must end with a question and avoid disclosing the answer. Construct paired prompts with and without a named persona. Then inspect fixture responses under both contracts. This makes the difference between prompt construction and outcome evaluation explicit.

## Implementation

Save as `prompt-role.py` and run `python prompt-role.py` with Python 3.11 or newer.

```python
facts = "A joins an empty FIFO queue. B joins next. Remove one item."
rules = {
    "tutor": "State who leaves first and explain arrival order in at most 30 words.",
    "interviewer": "Ask one question about the removal without giving the answer."}

def build(audience, named):
    role = f"You are a {audience}. " if named else ""
    return [("system", role + rules[audience]), ("user", facts)]

def check(audience, answer):
    s = answer.strip().lower()
    disclosed = "a leaves first" in s
    if audience == "tutor":
        return disclosed and "arrived first" in s and len(s.split()) <= 30
    return s.endswith("?") and s.count("?") == 1 and not disclosed

explanation = "A leaves first because A arrived first."
question = "Which item leaves the queue first, and why?"
for audience in rules:
    named, plain = build(audience, True), build(audience, False)
    assert named[1] == plain[1] and named[0][1].endswith(plain[0][1])
    print(audience, check(audience, explanation), check(audience, question))
assert not check("interviewer", "A leaves first. Why?")
assert check("tutor", explanation)
```

```text
tutor True False
interviewer False True
```

## Reading the result

The same explanation passes the tutor check and fails the interviewer check. The prompt pairs differ only in the persona sentence. No real model responses are collected here. A proper evaluation would send all four variants for several traces, blind the reviewers to the prompt condition and grade factual accuracy separately from audience fit.

The phrase matcher can miss paraphrases. An answer such as B is removed last could leak the solution without using the forbidden phrase. It could also reject a correct explanation with alternate wording. Use such checks for narrow regression cases and independently review meaning when the output is free text.

## Preserve the evidence boundary

An instruction to sound authoritative can create a misleading impression of certainty. Ask for explicit uncertainty when the answer depends on unavailable facts. Keep access controls, approved actions and source selection outside stylistic prompts. A useful role description explains how to communicate the evidence the model actually has.

## Interview questions

### Can a role improve factual performance?

It might help a particular task by cueing useful patterns, but the effect is model and task dependent. Evaluate it against a baseline with the same concrete requirements.

### Why separate audience and expertise?

A novice audience needs definitions and examples. A technical reviewer may want assumptions and edge cases. Merely naming an expert does not identify who will read the answer.

### Which comparison isolates the role label?

Compare the same facts and task constraints with and without the added persona sentence. Comparing the tutor instructions directly to the interviewer instructions changes the objective as well.

## Revision

Give a role measurable responsibilities, hold facts fixed and evaluate correctness independently of voice or tone.
