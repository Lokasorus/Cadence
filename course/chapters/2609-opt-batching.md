{"id": "opt-batching", "p": "ai", "g": "Generative AI", "title": "Continuous batching", "level": "Advanced", "tags": ["Refill decoder slots as individual requests finish", "Optimization"], "prerequisites": "Autoregressive decoding, queues and cache capacity", "related": ["opt-kv", "gen-decoder-only"], "sources": {"Hugging Face · Continuous batching": "https://huggingface.co/docs/transformers/en/continuous_batching", "Kwon et al. · Efficient memory management with PagedAttention": "https://arxiv.org/abs/2309.06180"}, "date": "2027-01-01", "module": "Optimization"}

## Refill decoder slots as individual requests finish

A server accepts one request for a short title and another for a long explanation. In a static batch the title may finish quickly while its slot sits unused until the explanation ends. A waiting request experiences extra queueing even though there is room for another sequence. Continuous batching revisits scheduling at iteration boundaries and can replace finished sequences without waiting for a full batch to complete.

## Distinguish admission, prefill and decode

An arriving request joins a queue. Admission depends on available sequence slots and memory for prompt and generated states. Prefill initializes the prompt's cache. Decode iterations advance active sequences, often by one token each. An end marker, length limit or cancellation releases the sequence and its cache allocation.

A request count alone can be misleading. Two long prompts may consume more cache than dozens of short ones. Real schedulers often combine a sequence cap with token and memory budgets. Chunked prefill can spread prompt work across iterations so a large arrival does not indefinitely delay ongoing generations.

## Decide which latency to optimize

Time to first token includes queuing and prefill. Inter-token latency measures gaps after generation starts. End-to-end latency includes the entire response. Aggregate tokens per second can improve even when a particular long request suffers. Measure the distribution of each metric by request class under the same arrival process.

```dot
"Queue A, B, C, D" -> "Tick 1 A and B"
"Tick 1 A and B" -> "B finishes"
"B finishes" -> "Tick 2 A and C"
"Tick 2 A and C" -> "Tick 3 A and C"
"Tick 3 A and C" -> "Tick 4 A and D"
```

## Worked example

Four requests arrive together. A needs four decode steps, B one, C two and D one. The server has two slots. A static scheduler runs A and B together for four ticks, then C and D for two. A continuous scheduler can fit all eight generated tokens into four ticks. Simulate both using the same ordered queue and an explicit completion table.

## Implementation

Save as `opt-batching.py` and run `python opt-batching.py` with Python 3.11 or newer.

```python
from collections import deque

def run(jobs, width, continuous):
    if width <= 0 or any(n <= 0 for n in jobs.values()):
        raise ValueError("invalid workload")
    waiting = deque(jobs)
    left = dict(jobs)
    active, finish, trace = [], {}, []
    while active or waiting:
        if continuous or not active:
            while waiting and len(active) < width:
                active.append(waiting.popleft())
        trace.append("".join(active))
        for name in active:
            left[name] -= 1
            if left[name] == 0:
                finish[name] = len(trace)
        active = [name for name in active if left[name]]
    return trace, finish

jobs = {"A": 4, "B": 1, "C": 2, "D": 1}
for mode in [False, True]:
    trace, finish = run(jobs, 2, mode)
    print(trace, finish)
    assert sum(map(len, trace)) == sum(jobs.values())
assert run(jobs, 2, True)[1] == {"A": 4, "B": 1, "C": 3, "D": 4}
assert len(run(jobs, 2, False)[0]) == 6
assert run({}, 2, True) == ([], {})
```

```text
['AB', 'A', 'A', 'A', 'CD', 'C'] {'B': 1, 'A': 4, 'D': 5, 'C': 6}
['AB', 'AC', 'AC', 'AD'] {'B': 1, 'C': 3, 'A': 4, 'D': 4}
```

## Reading the result

B completes on tick one in both schedules. In continuous mode C takes the free slot immediately on tick two, finishes at tick three and makes room for D. Static utilization is eight useful token steps divided by twelve available slot steps. Continuous utilization reaches eight out of eight in this idealized workload.

This is a decode-only event simulation. It assumes prefilled requests, identical tick duration, enough cache memory and known completion lengths. Actual decoding discovers an end marker at runtime and larger batches can change kernel time. Four simulated ticks are not a measured service latency.

## Handle pressure and fairness

A strict first-in queue can block many small requests behind one that does not fit. Always choosing the shortest request can starve longer work. Consider bounded waiting time or reserved capacity for long requests. Enforce cancellation and free memory only once the engine can safely reuse it. Log queue delay, active sequences, preemptions and cache occupancy.

## Interview questions

### What is the scheduling boundary?

A decode iteration is a convenient point to remove finished sequences and form the next batch. The engine must keep cache ownership and output order aligned across slot changes.

### Does a larger maximum batch always increase throughput?

Larger batches can improve hardware utilization up to resource limits. Longer iterations, memory pressure and preemption can offset the benefit. Measure at the intended workload.

### Why might a newly admitted prompt slow existing streams?

Its prefill competes for compute and memory bandwidth. Limit prefill work per iteration or schedule it separately when inter-token latency is important.

## Revision

Refill slots at iteration boundaries, account for token and cache budgets and measure both throughput and per-request latency. Use simulations for scheduling logic and serving traces for performance.
