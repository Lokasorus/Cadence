{"id": "mutex", "p": "book", "g": "Operating systems", "title": "Mutexes", "level": "Intermediate", "tags": ["Protecting a two-account invariant", "Operating systems"], "prerequisites": "Critical sections and thread lifetime", "related": ["races", "semaphores", "deadlock"], "sources": {"Mutex vs Semaphore - GeeksforGeeks": "https://www.geeksforgeeks.org/operating-systems/mutex-vs-semaphore/", "threading — Thread-based parallelism — Python 3.15.3 documentation": "https://docs.python.org/3/library/threading.html", "Operating Systems: Three Easy Pieces": "https://pages.cs.wisc.edu/~remzi/OSTEP/"}, "date": "2026-12-31"}

## Protecting a two-account invariant

A mutex lets one participant at a time enter a protected region. The useful guarantee comes from agreement. Every access that relies on the invariant must use the same synchronization protocol, including a reader that needs a consistent snapshot.

Suppose two accounts contain ten credits each. A transfer checks the source balance, subtracts one and adds one to the destination. A reader between the writes could see a total of nineteen. Protecting each balance with a separate lock can still expose that intermediate state unless the operation acquires both consistently. A single lock is often the simplest starting point.

A contended blocking lock can put a caller to sleep. A spinlock repeatedly checks until it can proceed, consuming processor time. Spinning may make sense for a very short hold on another active core. It is costly if the holder cannot run.

```dot
"Transfer request" -> "Acquire shared lock" -> "Check balance"
"Check balance" -> {"Reject" "Debit and credit"}
{"Reject" "Debit and credit"} -> "Release lock"
```

## Worked example

Two workers each try to move seven credits out of the same ten-credit account. Whichever enters first leaves three. The second rechecks inside the lock and fails. The winning thread is unpredictable, but the resulting balances are deterministic.

## Implementation

Save as `mutex.py` and run `python mutex.py` with Python 3.11 or newer.

```python
from concurrent.futures import ThreadPoolExecutor
from threading import Lock

balances = [10,10]
guard = Lock()
def transfer(amount):
    if amount <= 0:
        raise ValueError("positive amount required")
    with guard:
        if balances[0] < amount:
            return False
        balances[0] -= amount
        balances[1] += amount
        return True

with ThreadPoolExecutor(max_workers=2) as pool:
    outcomes = list(pool.map(transfer,[7,7]))
print(sum(outcomes),balances)
assert sum(outcomes) == 1 and balances == [3,17]
assert sum(balances) == 20
```

```text
1 [3, 17]
```

## Reading the result

The context manager releases the lock even on an early return. Reading balances after the pool exits is safe because all calls have finished. Each transfer does constant arithmetic but waiting time depends on contention and scheduling. Keeping network calls outside the lock reduces contention. If such a call influences the decision, revalidate the state after reacquiring the lock.

## Interview questions

### Why not give each worker its own lock?

Distinct locks can both be acquired simultaneously. The lock must be shared by all participants protecting the same state.

### Does releasing a lock roll back partial changes?

No. Exception-safe release prevents a stuck lock. Validate before mutation or stage the complete new state before publication when updates can fail.

### When would you split a global lock?

Once measured contention on independent accounts dominates. Acquire account locks in a consistent order, and define how a reader obtains a snapshot spanning multiple accounts.

## Revision

Write down the protected invariant first. Lock the full operation, include dependent readers and separate exception safety from rollback.
