{"id": "fw-autogen", "p": "ai", "g": "Agentic AI", "title": "AutoGen", "level": "Intermediate", "tags": ["Replay a two-agent conversation with AutoGen AgentChat", "Frameworks"], "prerequisites": "Agent roles, task messages and replay tests", "related": ["pattern-collaboration", "pattern-parallel", "fw-langchain"], "sources": {"Microsoft AutoGen · AgentChat quickstart": "https://microsoft.github.io/autogen/stable/user-guide/agentchat-user-guide/quickstart.html", "Microsoft AutoGen · Replay model client": "https://microsoft.github.io/autogen/stable/reference/python/autogen_ext.models.replay.html", "Wu et al. · AutoGen": "https://arxiv.org/abs/2308.08155"}, "date": "2027-01-01", "module": "Frameworks"}

## Replay a two-agent conversation with AutoGen AgentChat

A writer creates a study card. A reviewer should stop the exchange when the card is acceptable or request a correction if the evidence is incomplete. A conversation framework handles message delivery and team execution. The application still needs a definition of completion and a bound on the number of messages.

Microsoft AutoGen's AgentChat package provides agents and teams. A round-robin team gives each participant a turn in a fixed order. This is useful for a predictable writer-reviewer exchange. A model-directed selector is more flexible but introduces an additional decision that needs evaluation.

## Test a conversation by replay

A replay client returns prepared responses through the model interface. This exercises the actual framework while keeping the conversation reproducible. Use separate clients for the writer and reviewer so a scheduling mistake cannot silently consume the other role's next response.

A termination condition can inspect messages for a specific signal. Restrict the signal to the reviewer and combine it with a maximum number of messages. A phrase inside an ordinary user message should not count as reviewer approval. A text signal is a convenient fixture. A production approval event should use a more explicit contract and a trusted decision source.

```dot
"Task message" -> "Writer"
"Writer" -> "Reviewer"
"Reviewer" -> "Request correction"
"Request correction" -> "Writer"
"Reviewer" -> "Stop team"
"Message limit" -> "Stop team"
```

## Worked example

The first draft defines a stack while calling it a queue. The reviewer requests a change. The second draft fixes the ordering rule and the reviewer emits a completion marker. Use actual AssistantAgent instances, a RoundRobinGroupChat team and replay model clients. Inspect the author sequence and release the clients at the end.

## Implementation

Install the required packages in a virtual environment with `python -m pip install autogen-agentchat==0.7.5 autogen-ext==0.7.5`.

Save as `fw-autogen.py` and run `python fw-autogen.py` with Python 3.11 or newer.

```python
# dependency autogen-agentchat==0.7.5 autogen-ext==0.7.5
# environment agents
import asyncio
from autogen_agentchat.agents import AssistantAgent
from autogen_agentchat.conditions import MaxMessageTermination, TextMentionTermination
from autogen_agentchat.teams import RoundRobinGroupChat
from autogen_ext.models.replay import ReplayChatCompletionClient

async def main():
    drafts = ReplayChatCompletionClient(chat_completions=[
        "A queue returns the last arrival first.",
        "A queue returns the first arrival first."
    ])
    reviews = ReplayChatCompletionClient(chat_completions=[
        "Correct the ordering rule.", "CARD_ACCEPTED"
    ])
    try:
        writer = AssistantAgent("writer", model_client=drafts,
                                system_message="Write one definition.")
        reviewer = AssistantAgent("reviewer", model_client=reviews,
                                  system_message="Check FIFO before accepting.")
        approved = TextMentionTermination("CARD_ACCEPTED", sources=["reviewer"])
        team = RoundRobinGroupChat(
            participants=[writer, reviewer],
            termination_condition=approved | MaxMessageTermination(6))
        result = await team.run(task="Define a queue.")
        authors = [msg.source for msg in result.messages]
        print(authors)
        print(result.messages[-2].content)
        print(result.messages[-1].content)
        assert authors == ["user", "writer", "reviewer", "writer", "reviewer"]
        assert result.messages[-1].content == "CARD_ACCEPTED"
        assert result.stop_reason
    finally:
        await drafts.close()
        await reviews.close()

asyncio.run(main())
```

```text
['user', 'writer', 'reviewer', 'writer', 'reviewer']
A queue returns the first arrival first.
CARD_ACCEPTED
```

## Reading the result

The message list contains the initial user request plus four agent responses. The reviewer asks for a correction on its first turn. The next writer response changes the rule. The reviewer then supplies the marker and ends the team before the separate message ceiling is reached. The card is the penultimate message. Treating the final message as the card would display the approval marker instead.

This fixture guarantees a particular sequence by replaying known text. It does not measure a model's ability to detect a mistaken definition. To test a learned reviewer, include plausible false statements and correct paraphrases. Check which source emitted the stopping event and whether that event actually implies approval.

## Control conversation growth

Later participants may receive earlier messages. The input cost can grow substantially when each new turn repeats the entire conversation. Limit task length, preserve required evidence and consider sending compact artifacts instead. Use fresh teams or the documented reset behavior when starting independent tasks. This example targets the pinned AgentChat interface.

## Interview questions

### Why choose round-robin selection?

The intended sequence alternates writing and reviewing. A deterministic scheduler makes missing and extra turns easy to detect.

### Does a team stop mean the card passed?

The team may also stop because it reached a limit. Inspect the stopping condition and final reviewer event before declaring the artifact accepted.

### What should a replay test assert beyond final text?

Check the participating roles, message order, number of calls, stop state and which message contains the actual artifact.

## Revision

Use distinct participants and bounded termination. Replay known responses to test the conversation protocol, and evaluate real reviewer quality separately.
