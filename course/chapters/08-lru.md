{"id":"lru","p":"lld","g":"Machine coding","title":"LRU cache","level":"Intermediate","tags":["hash map","linked list","eviction","C++17","Java"],"prerequisites":"Hash tables, pointers and iterators","related":["strategy","shortener"],"sources":{"InterviewBit · LRU problem":"https://www.interviewbit.com/problems/lru-cache/","GeeksforGeeks · Linked list design":"https://www.geeksforgeeks.org/dsa/lru-cache-implementation-using-double-linked-lists/","Redis · Eviction policies":"https://redis.io/docs/latest/develop/reference/eviction/"},"date":"2026-12-31"}

## Requirements and decisions

Cadence keeps a small set of recently opened chapters in memory. A hit should make a chapter more likely to remain available. When space runs out, discard the chapter whose most recent access is oldest. This is **least recently used** eviction. The rule uses the order of accesses, so a clock is unnecessary.

For this interview implementation the capacity is a number of entries. Keys and values are integers. A successful read or an update counts as an access. A miss leaves the order unchanged. A capacity of zero stores nothing. A negative value can be valid, so absence must be distinguishable from −1. The public operations should take expected constant time.

## Why two data structures?

A map from key to (value, timestamp) makes lookup cheap. Finding the oldest timestamp on every eviction requires scanning all n entries. A list ordered by recency makes the oldest entry easy to find but locating a specific key can still cost O(n). Index the list nodes themselves to avoid that search.

```dot
"LRUCache\nget · put" -> {"Hash index\nkey → iterator" "Recency list\nfront = newest"}
"Hash index\nkey → iterator" -> "Entry\nkey, value" [style=dashed]
"Recency list\nfront = newest" -> "Entry\nkey, value"
```

Keep three invariants after every public call. Every live key occurs exactly once in the list. The map points to that exact node. The number of nodes never exceeds the capacity. Store the key in the node as well as the map so eviction can delete the map entry without a reverse search.

## Worked example

A capacity of two is enough to distinguish a true LRU cache from FIFO. Read key 1 after inserting key 2. A FIFO implementation would still evict 1. LRU must evict 2.

|Operation|Newest to oldest|Result|
|---|---|---|
|put(1,10)|1|insert|
|put(2,20)|2, 1|insert|
|get(1)|1, 2|10|
|put(3,30)|3, 1|evict 2|
|get(2)|3, 1|miss|
|put(1,11)|1, 3|replace|
|get(1)|1, 3|11|

## Implementation

Save the following single-file program as `cache.cpp`. Run `g++ -std=c++17 cache.cpp -o cache` and execute the resulting binary. A Boolean result indicates presence. The output argument changes only on a hit.

```cpp
#include <cassert>
#include <iostream>
#include <list>
#include <unordered_map>
#include <utility>

class Lru {
    using List = std::list<std::pair<int,int>>;
    List order;
    std::unordered_map<int,List::iterator> index;
    std::size_t capacity;
public:
    explicit Lru(std::size_t n) : capacity(n) {}
    Lru(const Lru&) = delete;
    Lru& operator=(const Lru&) = delete;
    bool get(int key, int& out) {
        auto it = index.find(key);
        if (it == index.end()) return false;
        order.splice(order.begin(), order, it->second);
        out = it->second->second;
        return true;
    }
    void put(int key, int value) {
        if (!capacity) return;
        auto it = index.find(key);
        if (it != index.end()) {
            it->second->second = value;
            order.splice(order.begin(), order, it->second);
            return;
        }
        order.emplace_front(key, value);
        try {
            index.emplace(key, order.begin());
        } catch (...) {
            order.pop_front();
            throw;
        }
        if (order.size() > capacity) {
            index.erase(order.back().first);
            order.pop_back();
        }
    }
};

int main() {
    Lru cache(2), disabled(0);
    int value = 0;
    cache.put(1,10);
    cache.put(2,20);
    assert(cache.get(1,value) && value == 10);
    cache.put(3,30);
    assert(!cache.get(2,value));
    cache.put(1,11);
    assert(cache.get(1,value) && value == 11);
    disabled.put(1,7);
    assert(!disabled.get(1,value));
    std::cout << value << std::endl;
}
```

### Java implementation

Save as `Plan.java` and run `javac Plan.java` then `java -ea Plan`. LinkedHashMap can maintain access order when its third constructor argument is true. The eviction hook runs after insertion.

```java
import java.util.*;

public class Plan {
    static class Cache extends LinkedHashMap<Integer,Integer> {
        private final int capacity;
        Cache(int capacity) {
            super(16, 0.75f, true);
            if (capacity < 0) throw new IllegalArgumentException();
            this.capacity = capacity;
        }
        protected boolean removeEldestEntry(Map.Entry<Integer,Integer> first) {
            return size() > capacity;
        }
    }
    public static void main(String[] args) {
        Cache c = new Cache(2);
        c.put(1,10);
        c.put(2,20);
        int first = c.get(1);
        assert first == 10;
        c.put(3,30);
        assert !c.containsKey(2);
        c.put(1,11);
        Cache empty = new Cache(0);
        empty.put(1,7);
        assert empty.isEmpty();
        System.out.println(c.get(1));
    }
}
```

Both implementations print the updated value.

```text
11
```

## Walkthrough and failure modes

The C++ map holds list iterators. The first arrow in `it->second->second` retrieves the iterator stored in the map. The next retrieves the value field in the list node. Moving a node with splice preserves its iterator. Erasing and reinserting it instead would require updating the map.

For a new key, insert the list node before publishing its iterator. If allocation of the map entry fails, remove the new node and propagate the error. Evict only after the insert succeeds. This briefly requires space for one extra node. A strict memory budget would call for preallocated slots.

Compiler-generated copying would copy the list nodes and also copy iterators still referring to the original list. This is why copying is disabled. A correct copy operation must rebuild the index against the new list.

## Cost and alternatives

Each splice and tail removal costs O(1). Hash table lookup is expected O(1) but can degrade to O(n). Space is O(capacity). O(1) does not imply a cheap operation on every machine. Each node adds pointers and a separate memory access. A fixed array of linked slots can improve locality.

An exact LRU policy is vulnerable to a long sequential scan that pushes out a small frequently used set. Frequency-based admission can protect that set. A time-to-live rule answers whether a value is still valid. Recency alone cannot establish freshness.

## Interview questions

### Can two threads call get under a shared read lock?

A hit mutates the list. Protect the lookup, movement and eviction under one mutex first. Sharding can reduce contention but changes eviction to per-shard ordering. A hot shard may evict a useful entry while another has spare space.

### How would you limit bytes instead of entries?

Maintain a total weight and subtract the old weight on replacement. Decide how to handle one oversized object. Evict repeatedly until the total fits. A single large insertion can now remove many entries.

### What would you test beyond the sample?

Compare random operation sequences against a slow reference list. Include repeated updates, capacity one, negative values and consecutive misses. Verify the next eviction by reading the expected survivor after every insertion.

## Revision

The map finds a node and the list defines recency. A hit is a write. The tail must carry its key. Verify iterator lifetime, exception handling and copy behavior before claiming a production-ready cache.
