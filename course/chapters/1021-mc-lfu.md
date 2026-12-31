{"id": "mc-lfu", "p": "lld", "g": "Machine coding", "title": "LFU cache", "level": "Advanced", "tags": ["Evict by frequency and resolve ties by recency", "Machine coding"], "prerequisites": "Hash maps, lists, iterators and the LRU contract", "related": ["lru", "strategy"], "sources": {"Cache Eviction Policies | System Design - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/cache-eviction-policies-system-design/", "LFU Cache - LeetCode": "https://leetcode.com/problems/lfu-cache/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Evict by frequency and resolve ties by recency

A reference app serves a small dictionary of frequently used definitions. During an import a student opens hundreds of one-off entries. An LRU cache can evict every useful definition in that scan. Least frequently used eviction protects entries that have repeatedly earned hits. This choice has its own cost. Yesterday's popular terms can outlive their usefulness.

Specify the scoring rule before choosing a container. A new key starts at frequency one. A successful read or an update to an existing value adds one. A miss changes nothing. At capacity remove a key with minimum score, choosing the least recently touched among ties. Values here are nonnegative integers so minus one unambiguously represents a miss. Zero capacity accepts no entries.

## Why two indexes suffice

Scanning all scores on insertion takes linear time. Instead store key to value, score and list position. For every active score maintain a list of keys from oldest to newest arrival at that score. A hit unlinks one key and appends it to the next list. Because every touch changes the score, arrival order within one list is exactly the recency order we need.

Keep one minimum score. If promotion empties the minimum list, the promoted item itself witnesses that the next score exists. Advance the minimum by exactly one. Insertion always sets it to one. This proof depends on increments of one and on eviction being immediately followed by insertion. A general delete operation can leave a gap.

```dot
"get A" -> "Remove A from score 1"
"Remove A from score 1" -> "Score 1: B oldest"
"Remove A from score 1" -> "Score 2: A"
"Score 1: B oldest" -> "Insert C / evict B"
"Insert C / evict B" -> "Score 1: C"
```

## Worked example

At capacity two, insert 1 and 2. Read 1 and insert 3. Key 2 loses on frequency. Read 3. Both survivors now have score two, ordered 1 then 3. Insert 4. Key 1 loses the tie. An update to 4 changes its value and promotes it without consuming another slot. The tests cover both eviction paths and an empty cache.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <list>
#include <unordered_map>
#include <cassert>
using namespace std;
class LFU {
    struct Entry { int value,score; list<int>::iterator pos; };
    unordered_map<int,Entry> items;
    unordered_map<int,list<int>> bins;
    size_t cap;
    int low=0;
    void touch(int k){
        Entry& e=items.at(k);
        int f=e.score;
        bins.at(f).erase(e.pos);
        if(bins.at(f).empty()){
            bins.erase(f);
            if(low==f) ++low;
        }
        auto& next=bins[++e.score];
        next.push_back(k);
        e.pos=prev(next.end());
    }
public:
    explicit LFU(size_t c):cap(c){}
    LFU(const LFU&)=delete;
    LFU& operator=(const LFU&)=delete;
    int get(int k){
        if(!items.count(k)) return -1;
        touch(k);
        return items.at(k).value;
    }
    void put(int k,int v){
        if(!cap) return;
        if(items.count(k)){
            items.at(k).value=v;
            touch(k);
            return;
        }
        if(items.size()==cap){
            auto& q=bins.at(low);
            items.erase(q.front());
            q.pop_front();
            if(q.empty()) bins.erase(low);
        }
        low=1;
        bins[1].push_back(k);
        items[k]={v,1,prev(bins[1].end())};
    }
};
int main(){
    LFU c(2);
    c.put(1,10); c.put(2,20);
    c.get(1); c.put(3,30);
    cout<<c.get(2)<<"\n";
    c.get(3); c.put(4,40);
    cout<<c.get(1)<<"\n";
    c.put(4,44);
    cout<<c.get(4)<<"\n";
    LFU zero(0);
    zero.put(1,1);
    assert(zero.get(1)==-1 && c.get(3)==30);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    static class Entry {
        int value,score=1;
        Entry(int v){value=v;}
    }
    Map<Integer,Entry> items=new HashMap<>();
    Map<Integer,LinkedHashSet<Integer>> bins=new HashMap<>();
    int low,cap;
    Plan(int n){cap=n;}
    void link(int k,int f){
        bins.computeIfAbsent(f,x->new LinkedHashSet<>()).add(k);
    }
    void touch(int k){
        var e=items.get(k);
        var q=bins.get(e.score);
        q.remove(k);
        if(q.isEmpty()){
            bins.remove(e.score);
            if(low==e.score) low++;
        }
        link(k,++e.score);
    }
    int get(int k){
        if(!items.containsKey(k)) return -1;
        touch(k);
        return items.get(k).value;
    }
    void put(int k,int v){
        if(cap<=0) return;
        if(items.containsKey(k)){
            items.get(k).value=v;
            touch(k);
            return;
        }
        if(items.size()==cap){
            var q=bins.get(low);
            int victim=q.iterator().next();
            items.remove(victim);
            q.remove(victim);
            if(q.isEmpty()) bins.remove(low);
        }
        low=1;
        items.put(k,new Entry(v));
        link(k,1);
    }
    public static void main(String[] args){
        Plan c=new Plan(2);
        c.put(1,10); c.put(2,20);
        c.get(1); c.put(3,30);
        System.out.println(c.get(2));
        c.get(3); c.put(4,40);
        System.out.println(c.get(1));
        c.put(4,44);
        System.out.println(c.get(4));
        Plan zero=new Plan(0);
        zero.put(1,1);
        assert zero.get(1)==-1 && c.get(3)==30;
    }
}
```

```text
-1
-1
44
```

## Reading the result

The two misses have different causes. The final 44 verifies replacement. List iterators avoid a scan in C++. Copying this cache would leave iterators pointing at the old lists, so the type disables copying. Java's insertion-ordered sets combine membership and order.

Both operations take expected O(1) with normal hashing. There are at most as many nonempty lists as keys, giving O(capacity) live entries and list nodes. Hash tables may retain previously allocated capacity. Use bounded workloads for these integer counters. At service scale choose wider counters and an explicit aging policy. A hit mutates three structures, so a shared read lock on get would permit corruption. Serialize a whole operation per cache or shard, accepting local eviction decisions.

## Interview questions

### Why remove empty frequency lists?

Repeatedly reading just one key can otherwise leave one empty container per historical score. Memory could grow with requests even at capacity one.

### Can expiry reuse the minimum update rule?

Expiring the last score-one entry might leave only score ninety. No promotion creates a score-two witness. Use an ordered index of live scores or a linked list of frequency buckets.

### How would you evaluate aging?

Replay a trace in which the hot set changes midstream. Measure hit rate and recovery time before and after the change, and include the CPU and synchronization cost of decay. Halving counters can merge lists and requires a defined tie rule.

## Revision

One index finds a key and another orders each frequency. The minimum shortcut is valid only under the specified transitions.
