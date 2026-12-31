{"id": "semaphores", "p": "book", "g": "Operating systems", "title": "Semaphores", "level": "Intermediate", "tags": ["Counting permissions to proceed", "Operating systems"], "prerequisites": "Locks and blocking", "related": ["mutex", "producer"], "sources": {"Mutex vs Semaphore - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/mutex-vs-semaphore/", "threading — Thread-based parallelism — Python 3.15.3 documentation": "https://docs.python.org/3/library/threading.html", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Counting permissions to proceed

Three connections serve eight workers. A mutex around every query would serialize work even when two connections sit idle. A counting semaphore represents the number of permissions still available. Acquisition consumes one permit or waits if none remain. Release returns a permit and can allow a waiting caller to proceed.

The count describes capacity, not the identity of a resource. If callers need actual connections, use a synchronized queue of handles or coordinate a separate inventory. A queue can carry both the availability signal and the object. A semaphore alone suffices for a limit on concurrent operations that manage their own handles.

A binary semaphore starts with a single permit and can signal between different participants. An ownership-enforcing mutex normally requires the acquiring thread to unlock it. Check the library contract before relying on ownership or wake-up order.

```dot
"Request" -> "Permit available?"
"Permit available?" -> "Enter" -> "Release" -> "Permit available?"
"Permit available?" -> "Wait" -> "Enter"
```

## Worked example

Use two permits and three attempts. The first two succeed. The third asks for immediate admission and receives false. Returning one permit admits the next attempt. At the end, returning one more permit than was acquired triggers a bounded semaphore error.

## Implementation

Save as `semaphores.py` and run `python semaphores.py` with Python 3.11 or newer.

```python
from threading import BoundedSemaphore

slots = BoundedSemaphore(2)
accepted = [slots.acquire(blocking=False) for _ in range(3)]
print(accepted)
assert accepted == [True,True,False]
slots.release()
with slots:
    assert not slots.acquire(blocking=False)
slots.release()
try:
    slots.release()
except ValueError:
    print("extra release detected")
else:
    raise AssertionError("unbalanced permits")
```

```text
[True, True, False]
extra release detected
```

## Reading the result

The first release brings the count to one. Entering the context consumes it. Leaving the context and the explicit release restore both. A failed nonblocking acquire must never be paired with release. Admission requires constant bookkeeping in this example. Under contention the real cost includes queue management, waking a thread and waiting for service.

## A second case · Mutexes, spinlocks and semaphores

A mutex grants exclusive access to one owner. A counting semaphore grants up to a configured number of concurrent admissions. A spinlock repeatedly tests for ownership, making sense only when the holder can run and release it very soon. The protected resource determines which constraint matters.

An eight-worker server has three independent database connections. Three requests can proceed and five wait. When one returns its connection and releases a permit, one waiter can enter while the other two active requests continue.

Acquire a permit before taking a resource and release it even on errors. A leaked permit permanently reduces capacity until repaired.

## Interview questions

### What is a permit leak?

A successful acquire with no matching release permanently reduces available capacity. Put release in a finally block or a context manager.

### Does a semaphore enforce ten requests per second?

It limits simultaneous work. Ten fast operations can finish and immediately admit ten more. A rate limiter requires an explicit time policy.

### Could a resource limit cause deadlock?

If each worker holds one permit and waits for a second, the pool can run dry with no worker able to finish. Acquire sufficient capacity atomically or redesign the work to require one unit.

## Revision

Track successful acquisitions, release each exactly once and distinguish concurrency limits from rates and resource identity.
