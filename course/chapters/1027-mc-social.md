{"id": "mc-social", "p": "lld", "g": "Machine coding", "title": "Social media", "level": "Advanced", "tags": ["Merge author timelines into a recent feed", "Machine coding"], "prerequisites": "Sets, priority queues and append-only arrays", "related": ["mc-scheduler", "pattern-iterator"], "sources": {"LeetCode · 355 · Design Twitter": "https://leetcode.com/problems/design-twitter/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Merge author timelines into a recent feed

A reading club lets members follow authors and see the latest updates in reverse publication order. An implementation that scans every post ever written slows down even when the viewer follows two people. Copying a post into every follower's inbox makes reads cheap but makes publishing expensive for a popular author. For a small club with frequent membership changes, construct the feed on demand.

Keep each author's posts in append order. A global increasing sequence identifies publication order within this one process. A post's display ID may have been assigned by another system and need not increase. The viewer always sees their own posts. Following is idempotent and includes an author's history. Unfollowing removes the author from the next result. Everyone's posts are public in this exercise. A private service must check eligibility on each read.

## A heap of candidates

For each visible author place a cursor on their newest post. The maximum among these heads is the newest visible post overall. Every unexamined item in a timeline is older than its current head. Emit the maximum, advance only that author's cursor toward older posts and reinsert it if anything remains. This restores the invariant for the next selection. Stop at k items or when the heap empties.

A cursor contains an author, an array index and a sequence number. It owns no post content. Keep timelines stable for the duration of the read. The exercise uses serialized operations. A concurrent implementation can capture immutable snapshots or hold a short read lock to collect candidates.

```dot
"Author 1: 90 then 4" -> "Head 4"
"Author 2: 12 then 7" -> "Head 7"
"Head 4" -> "Max sequence"
"Head 7" -> "Max sequence"
"Max sequence" -> "Emit 7"
"Emit 7" -> "Compare 12 with 4"
```

## Worked example

Publish display IDs 90, 12, 4 and 7 in that order, alternating authors. Viewer 1 follows author 2 twice. With k equal to three, the heap initially holds sequences 3 and 4. Emit 7 and replace it with 12 at sequence 2. Next emit 4 and replace it with 90 at sequence 1. Emit 12 and stop. Unfollow author 2 and request another page from the start. Only 4 and 90 remain.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <queue>
#include <set>
#include <tuple>
#include <vector>
#include <cassert>
using namespace std;
class Club {
    int seq=0;
    map<int,vector<pair<int,int>>> posts;
    map<int,set<int>> links;
public:
    void post(int a,int id){posts[a].push_back({++seq,id});}
    void follow(int v,int a){links[v].insert(a);}
    void unfollow(int v,int a){links[v].erase(a);}
    vector<int> feed(int v,int k){
        auto authors=links[v];
        authors.insert(v);
        priority_queue<tuple<int,int,int>> heap;
        for(int a:authors){
            auto it=posts.find(a);
            if(it!=posts.end()){
                auto& p=it->second;
                heap.emplace(p.back().first,a,int(p.size())-1);
            }
        }
        vector<int> out;
        while(!heap.empty() && k-->0){
            auto head=heap.top(); heap.pop();
            int a=get<1>(head), i=get<2>(head);
            auto& p=posts.at(a);
            out.push_back(p[i].second);
            if(i>0) heap.emplace(p[i-1].first,a,i-1);
        }
        return out;
    }
};
int main(){
    Club c;
    c.post(1,90); c.post(2,12); c.post(1,4); c.post(2,7);
    c.follow(1,2); c.follow(1,2);
    for(int id:c.feed(1,3)) cout<<id<<"\n";
    c.unfollow(1,2);
    auto own=c.feed(1,3);
    assert((own==vector<int>{4,90}) && c.feed(3,3).empty());
    cout<<own.size()<<"\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    record Post(int seq,int id){}
    record Head(int seq,int author,int index){}
    int serial;
    Map<Integer,List<Post>> posts=new HashMap<>();
    Map<Integer,Set<Integer>> links=new HashMap<>();
    void post(int a,int id){
        posts.computeIfAbsent(a,x->new ArrayList<>()).add(new Post(++serial,id));
    }
    void follow(int v,int a){links.computeIfAbsent(v,x->new HashSet<>()).add(a);}
    void unfollow(int v,int a){if(links.containsKey(v)) links.get(v).remove(a);}
    List<Integer> feed(int v,int k){
        var authors=new HashSet<>(links.getOrDefault(v,Set.of()));
        authors.add(v);
        var heap=new PriorityQueue<>(Comparator.comparingInt(Head::seq).reversed());
        for(int a:authors){
            var p=posts.get(a);
            if(p!=null){
                int i=p.size()-1;
                heap.add(new Head(p.get(i).seq(),a,i));
            }
        }
        var out=new ArrayList<Integer>();
        while(!heap.isEmpty() && k-->0){
            var h=heap.remove();
            var p=posts.get(h.author());
            int i=h.index();
            out.add(p.get(i).id());
            if(i>0) heap.add(new Head(p.get(i-1).seq(),h.author(),i-1));
        }
        return out;
    }
    public static void main(String[] args){
        Plan c=new Plan();
        c.post(1,90); c.post(2,12); c.post(1,4); c.post(2,7);
        c.follow(1,2); c.follow(1,2);
        c.feed(1,3).forEach(System.out::println);
        c.unfollow(1,2);
        var own=c.feed(1,3);
        assert own.equals(List.of(4,90)) && c.feed(3,3).isEmpty();
        System.out.println(own.size());
    }
}
```

```text
7
4
12
2
```

## Reading the result

The final two is a count. The earlier three lines are display IDs. Sorting those IDs numerically would produce a different result. With f visible authors and at most k results, repeated heap insertion and removal costs O((f+k) log(f+1)). Add author lookups, logarithmic in indexed users for C++ and expected constant for Java. Temporary space is O(f+k). Persistent storage grows with posts and follow edges. Use wider durable sequence numbers when histories can outlive the demonstration counter.

## Interview questions

### Why insert the viewer into a set?

The viewer must see their own posts even without a self-follow. Set membership also prevents duplicate cursors if a self-follow exists.

### How would pagination handle a new post arriving between reads?

Return the last emitted sequence as an exclusive upper bound. Binary search each timeline for its newest eligible item below that bound. Decide whether follow changes apply immediately or a snapshot is required.

### What if most users follow thousands of authors?

Measure candidate scans and fan-out cost. Precompute ordinary authors' inbox entries and merge high-fan-out authors at read time. Remove stale duplicates by post identity and enforce deletions and blocks before returning results.

## Revision

Order by publication sequence. Hold one candidate per visible author and replace only the winning cursor.
