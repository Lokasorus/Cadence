{"id": "agentprod-tracing", "p": "ai", "g": "Agentic AI", "title": "Tracing", "level": "Advanced", "tags": ["Explain latency without double-counting parallel work", "Production"], "prerequisites": "Parallel work, latency and request IDs", "related": ["ai-observability", "agentprod-tool-eval"], "sources": {"OpenTelemetry · Python instrumentation": "https://opentelemetry.io/docs/languages/python/instrumentation/", "LangSmith · Custom instrumentation": "https://docs.langchain.com/langsmith/annotate-code", "Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents"}, "date": "2027-01-01", "module": "Production"}

## Explain latency without double-counting parallel work

A trace follows one request across planning, tool execution and response generation. Each timed operation is a span with an identity, start, finish and relationship to other spans. A parent groups its children. Parallel siblings can overlap even though both contribute to resource consumption.

An assistant takes 120 milliseconds from admission to delivery. One tool occupies 60 milliseconds and another occupies 50. Subtracting both durations from the parent suggests only ten milliseconds remain. If they overlap for thirty milliseconds, they cover only eighty milliseconds of the parent's timeline. Forty milliseconds remain outside those child intervals.

## Read time in context

Inclusive duration measures the span from start to finish. Exclusive wall time subtracts the union of directly nested child intervals. The uncovered time may include scheduling, waiting for an uninstrumented dependency or actual computation. It cannot be equated with CPU time.

Keep trace identifiers distinct from application identifiers. A user request may have several attempts, each with its own span. Link attempts to the same logical operation so retries can be diagnosed without interpreting them as new users.

```dot
"request 0 to 120" -> "search 10 to 70"
"request 0 to 120" -> "lookup 40 to 90"
"search 10 to 70" -> "union 10 to 90"
"lookup 40 to 90" -> "union 10 to 90"
"union 10 to 90" -> "40 ms outside"
```

## Worked example

Implement an interval sweep on a single monotonic clock. Check that every direct child is inside its parent. A nested interval should add zero coverage and two touching intervals should join without introducing a gap. The example also checks an empty trace segment.

## Implementation

Save as `agentprod-tracing.py` and run `python agentprod-tracing.py` with Python 3.11 or newer.

```python
def breakdown(parent, children):
    start, end = parent
    if end < start:
        raise ValueError("invalid parent")
    cursor, total, covered = start, 0, 0
    gaps = []
    for left, right in sorted(children):
        if not start <= left <= right <= end:
            raise ValueError("outside parent")
        total += right - left
        if left > cursor:
            gaps.append((cursor, left))
        covered += max(0, right - max(left, cursor))
        cursor = max(cursor, right)
    if cursor < end:
        gaps.append((cursor, end))
    free = end - start - covered
    assert sum(b-a for a,b in gaps) == free
    return total, covered, free, gaps

result = breakdown((0,120), [(40,90),(10,70)])
assert result == (110,80,40,[(0,10),(90,120)])
assert breakdown((0,10), [(0,5),(5,10),(1,3)])[2] == 0
assert breakdown((0,10), [])[2] == 10
print("work, covered, outside, gaps", result)
try:
    breakdown((2,7), [(1,3)])
except ValueError as e:
    print(e)
```

```text
work, covered, outside, gaps (110, 80, 40, [(0, 10), (90, 120)])
outside parent
```

## Reading the result

The cursor marks the furthest covered point. The second interval starts before that cursor, so it adds only the extension from 70 to 90. The sum of durations measures 110 child milliseconds. The union measures 80 elapsed milliseconds. Instrumenting the final 30-millisecond gap could reveal serialization or response rendering overhead.

Sorting costs O(n log n) for n children. A time-ordered stream permits a linear sweep. Distributed clocks can disagree and asynchronous work can outlive its parent. Check timestamp provenance before applying the nesting assumption and use causal links for detached work. Capture operation names and safe size buckets instead of raw prompts.

## Interview questions

### Why avoid subtracting grandchildren again?

A grandchild's time is already inside its direct parent under the nesting assumption. Removing it again corrupts the uncovered duration.

### Is the longest child necessarily the bottleneck?

No. Another parallel branch might finish later or block additional dependent work. Inspect the full chain leading to delivery.

### How can sampling affect diagnosis?

Uniform sampling may omit rare slow paths. Preserve representative ordinary requests and a controlled sample of errors or slow traces while respecting privacy.

## Revision

Compare total work with elapsed coverage, account for overlap and investigate uncovered gaps before attributing cost.
