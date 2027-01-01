{"id": "fw-google-adk", "p": "ai", "g": "Agentic AI", "title": "Google ADK", "level": "Intermediate", "tags": ["Run a custom Google ADK agent and inspect session events", "Frameworks"], "prerequisites": "Async generators, sessions and event streams", "related": ["agent-architecture", "mem-short", "agent-observation"], "sources": {"Google ADK · Custom workflows": "https://google.github.io/adk-docs/agents/custom-agents/", "Google ADK · Agent runtime": "https://google.github.io/adk-docs/runtime/", "LangGraph · Graph API": "https://docs.langchain.com/oss/python/langgraph/graph-api"}, "date": "2027-01-01", "module": "Frameworks"}

## Run a custom Google ADK agent and inspect session events

A learner enters a lesson name and wants a short response from a catalog. The application needs a session history that can be inspected after each request. Google Agent Development Kit, or ADK, separates the agent's behavior from the runtime that manages an invocation and its events.

A custom agent can implement deterministic behavior using the BaseAgent interface. A runner supplies the invocation context and consumes the events yielded by the agent. A session service associates the interaction with an application, user and session. This allows application logic to distinguish two independent conversations even when they use the same agent definition.

## Follow an invocation

Create a session before submitting a message. The runner receives a content object with a user role and text parts. The custom agent reads the current user content, performs a bounded local lookup and yields an event with an author and a response. The caller consumes the asynchronous stream and extracts the relevant final text.

One invocation can produce several events. Some systems emit intermediate tool requests or partial content. A client that displays every event as a separate final reply can repeat information or show internal execution details. Decide which event types are appropriate for the learner and keep the rest for controlled diagnostics.

```dot
"User content" -> "In-memory runner"
"In-memory runner" -> "Session service"
"In-memory runner" -> "Custom catalog agent"
"Custom catalog agent" -> "Response event"
"Response event" -> "Session history"
"Response event" -> "Display final text"
```

## Worked example

Run an ADK agent without a cloud model or credentials. Send one known and one unknown lesson title to the same in-memory session. Count the stored user messages and agent replies, then verify their order. Close the runner when the exercise finishes.

## Implementation

Install the required packages in a virtual environment with `python -m pip install google-adk==2.17.1`.

Save as `fw-google-adk.py` and run `python fw-google-adk.py` with Python 3.11 or newer.

```python
# dependency google-adk==2.17.1
# environment adk
import asyncio
from google.adk.agents import BaseAgent
from google.adk.events import Event
from google.adk.runners import InMemoryRunner
from google.genai import types

class CatalogAgent(BaseAgent):
    async def _run_async_impl(self, ctx):
        text = ctx.user_content.parts[0].text.strip().lower()
        answer = {"queues": "Queues takes 12 minutes."}.get(text, "Unknown lesson.")
        content = types.Content(role="model", parts=[types.Part(text=answer)])
        yield Event(author=self.name, content=content)

async def main():
    runner = InMemoryRunner(agent=CatalogAgent(name="catalog"), app_name="study")
    session_args = dict(app_name="study", user_id="reader", session_id="one")
    try:
        await runner.session_service.create_session(**session_args)
        answers = []
        for title in ["Queues", "Unknown"]:
            question = types.Content(role="user", parts=[types.Part(text=title)])
            async for event in runner.run_async(
                user_id="reader", session_id="one", new_message=question
            ):
                if event.author == "catalog" and event.is_final_response() and event.content:
                    answers.append(event.content.parts[0].text)
        session = await runner.session_service.get_session(**session_args)
        authors = [event.author for event in session.events]
        print(answers)
        print(authors)
        assert answers == ["Queues takes 12 minutes.", "Unknown lesson."]
        assert authors == ["user", "catalog", "user", "catalog"]
    finally:
        await runner.close()

asyncio.run(main())
```

```text
['Queues takes 12 minutes.', 'Unknown lesson.']
['user', 'catalog', 'user', 'catalog']
```

## Reading the result

Each invocation appends a user event and a catalog reply. The handler lowercases the first text part and checks the dictionary. The unknown input returns an explicit missing result. The session history includes four events, while the display list contains just the two final responses. The example assumes one text part per message. A production input adapter should check for unsupported or empty content before accessing it.

The in-memory runner is useful for local development and tests. It does not supply durable cross-process history. A persistent service needs an appropriate session implementation, access checks and a retention policy. Reusing the same session for unrelated users would mix their histories even if the application has a single shared agent.

## Integrate a model deliberately

A model-based agent might interpret free-form questions or select among several catalog tools. Keep the authoritative lookup separate and preserve the same tests for session ownership and final-event handling. The fixture measures event flow through the actual ADK runtime. It makes no claims about provider response time or model accuracy.

## Interview questions

### Why use an asynchronous generator?

A single invocation can emit several events over time. Yielding a stream lets the runner process them incrementally and recognize the final response.

### What identifies a session?

The application, user and session identifiers together scope the conversation in this example. A host should derive identity from trusted context and enforce access.

### Why inspect the session after the calls?

A correct visible response alone would not show whether messages were stored twice, lost or associated with the wrong author. An event-order assertion tests that second responsibility.

## Revision

Separate agent logic from invocation and session handling. Use explicit authors, consume the event stream and test both the visible reply and the stored history.
