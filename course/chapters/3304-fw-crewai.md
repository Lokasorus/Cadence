{"id": "fw-crewai", "p": "ai", "g": "Agentic AI", "title": "CrewAI", "level": "Intermediate", "tags": ["Coordinate a study report with a typed CrewAI Flow", "Frameworks"], "prerequisites": "Event-driven workflows, validation and typed state", "related": ["pattern-orchestrator", "agent-workflows", "pattern-supervisor"], "sources": {"CrewAI · Flows": "https://docs.crewai.com/en/concepts/flows", "CrewAI · Custom language models": "https://docs.crewai.com/en/learn/custom-llm"}, "date": "2027-01-01", "module": "Frameworks"}

## Coordinate a study report with a typed CrewAI Flow

A course team needs a study report generated from a list of lesson durations. The report should include only lessons that fit the current break, and should explain when no lesson is short enough. The order of operations is known. A flow gives the application an explicit sequence before it introduces any model-based writing.

CrewAI offers Crews for organizing agents around tasks and Flows for coordinating work through events and state. A flow can combine ordinary Python functions with agent calls. Keeping arithmetic, input checks and publication criteria in deterministic functions makes it easier to tell whether a failure came from the controller or a generated explanation.

## Follow the event, then inspect state

A start method provides an entry point. A listener can run when the observed method finishes and receive its return value. The flow also has a state object. Use a small typed model for information that needs to survive across stages, such as the time budget and selected identifiers. Pass a local result directly to a listener when it is useful only at that transition.

Define one owner for each field. If several listeners are triggered independently and write the same field, the outcome can depend on completion order. The demonstration has one linear path. Every request receives a fresh flow instance so selections from the previous run cannot remain in the next one.

```dot
"Kickoff inputs" -> "Start with time limit"
"Start with time limit" -> "Filter eligible lessons"
"Filter eligible lessons" -> "Store selected IDs"
"Store selected IDs" -> "Render report"
"Render report" -> "Check returned state"
```

## Worked example

Use a typed CrewAI Flow with three methods. The start method reads a validated limit, the first listener computes the eligible topics and the final listener renders their names. Run two instances with different limits. Disable optional telemetry for the local exercise and capture library console messages so the displayed output is deterministic.

## Implementation

Install the required packages in a virtual environment with `python -m pip install crewai==1.15.56`.

Save as `fw-crewai.py` and run `python fw-crewai.py` with Python 3.11 or newer.

```python
# dependency crewai==1.15.56
# environment crew
import os
os.environ["CREWAI_DISABLE_TELEMETRY"] = "true"
os.environ["CREWAI_TRACING_ENABLED"] = "false"
os.environ["OTEL_SDK_DISABLED"] = "true"

from contextlib import redirect_stdout
from io import StringIO
from crewai.flow.flow import Flow, start, listen
from pydantic import BaseModel, Field

catalog = {"queues": 10, "trees": 18, "graphs": 25}

class ReportState(BaseModel):
    minutes: int = Field(default=0, ge=0)
    selected: list[str] = Field(default_factory=list)

class Report(Flow[ReportState]):
    @start()
    def budget(self):
        return self.state.minutes

    @listen(budget)
    def choose(self, minutes):
        self.state.selected = [name for name, cost in catalog.items() if cost <= minutes]
        return tuple(self.state.selected)

    @listen(choose)
    def render(self, choices):
        return ", ".join(choices) if choices else "No lesson fits"

def run(minutes):
    args = ReportState(minutes=minutes)
    with redirect_stdout(StringIO()):
        flow = Report()
        result = flow.kickoff(inputs={"minutes": args.minutes})
    return result, list(flow.state.selected)

first = run(18)
second = run(5)
print(first)
print(second)
assert first == ("queues, trees", ["queues", "trees"])
assert second == ("No lesson fits", [])
```

```text
('queues, trees', ['queues', 'trees'])
('No lesson fits', [])
```

## Reading the result

At eighteen minutes both queues and trees qualify individually. The list presents alternatives. Their combined duration exceeds eighteen minutes, so they must not be described as one schedule. At five minutes there are no eligible lessons. The second state is empty, which also checks for accidental sharing across runs.

This is an actual CrewAI Flow with deterministic steps. It uses no hosted language model and creates no Crew. The optional next step is a writing task that receives only the checked alternatives and their durations. A separate validator should reject a generated report that claims the learner can finish all alternatives in one break.

## Choose a coordination strategy

A linear scan costs time proportional to the catalog size. The control structure becomes more useful as the report gains branches, asynchronous work or review steps. Persisting workflow state introduces a separate need to manage revisions, storage lifetime and duplicate execution. Capturing stdout is convenient in this standalone test. In a concurrent application use configured logging instead of redirecting a process-wide stream.

## Interview questions

### When would a Crew add value?

A report that requires a research specialist and an editor may benefit from distinct roles and tools. The surrounding Flow can still enforce the sequence and final checks.

### Why use both the returned value and state?

The listener consumes a stage result while the state preserves the selection for later inspection. The test verifies that the rendered report agrees with the selected IDs.

### Can the flow reuse a previous state safely?

Only when the application deliberately restores the correct run and clears or replaces derived fields that no longer apply. Fresh instances provide a simple baseline for independent requests.

## Revision

Use a Flow to coordinate explicit events and typed state. Keep factual selection reproducible and introduce model-based tasks only where the report requires interpretation.
