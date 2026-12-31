{"id": "mc-meetings", "p": "lld", "g": "Machine coding", "title": "Meeting room booking", "level": "Intermediate", "tags": ["Find a fitting room by checking two neighbors", "Machine coding"], "prerequisites": "Ordered maps and half-open intervals", "related": ["mc-hotel", "mc-scheduler"], "sources": {"PostgreSQL: Documentation: 19: 8.17. Range Types": "https://www.postgresql.org/docs/current/rangetypes.html", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Find a fitting room by checking two neighbors

Two teams ask for a room at 10 am. One needs four chairs and the other needs twelve. Giving the small group the largest room can make a perfectly feasible schedule fail. Use best fit among free rooms, breaking ties by room ID. This online policy preserves large rooms when possible. It cannot guarantee a globally optimal schedule for future requests.

Use integer minutes on one common timeline. The interval [start,end) includes the start and excludes the end. A meeting ending at 60 can be followed by another starting at 60. Reject zero duration, negative starts and nonpositive attendance. Return a booking ID for cancellation. A room ID alone cannot identify one of many meetings in that room.

## A local proof of non-overlap

For each room maintain an ordered map from start to end. All stored intervals are valid and disjoint. Find the first meeting starting at or after the proposed start. If that meeting begins before the proposed end, reject. Otherwise every later meeting is safe. Among earlier meetings, only the one immediately before the proposed start could still be running. Its end must be at most the proposed start.

This argument relies on the disjointness invariant. With arbitrary overlapping input a long earlier meeting can extend past a short predecessor. Validate imported calendars before relying on the shortcut. An interval tree is useful when overlaps are legal and all conflicts must be returned.

```dot
"Room with enough seats" -> "First start at or after s"
"First start at or after s" -> "Next start >= e"
"Next start >= e" -> "Previous end <= s"
"Previous end <= s" -> "Reserve [s,e)"
"Reserve [s,e)" -> "Index by booking ID"
```

## Worked example

Room 1 has four seats and room 2 has twelve. Reserve [10,20) and [20,30) for small teams. Both fit room 1. A third request for [15,25) must use room 2. A party of eight now has nowhere to meet at [16,18). Cancel the third reservation and retry. It succeeds in room 2. Replaying the earlier cancellation must leave the replacement untouched.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <cassert>
using namespace std;
class Office {
    map<pair<int,int>,map<int,int>> rooms;
    map<int,pair<pair<int,int>,int>> bookings;
    int serial=0;
public:
    Office(){rooms[{4,1}]; rooms[{12,2}];}
    pair<int,int> book(int s,int e,int people){
        if(s<0 || s>=e || people<1) return {0,0};
        for(auto& r:rooms){
            if(r.first.first<people) continue;
            auto& m=r.second;
            auto next=m.lower_bound(s);
            if(next!=m.end() && next->first<e) continue;
            if(next!=m.begin() && prev(next)->second>s) continue;
            m[s]=e;
            bookings[++serial]={r.first,s};
            return {serial,r.first.second};
        }
        return {0,0};
    }
    bool cancel(int id){
        if(!bookings.count(id)) return false;
        auto b=bookings.at(id);
        rooms.at(b.first).erase(b.second);
        bookings.erase(id);
        return true;
    }
};
int main(){
    Office o;
    cout<<o.book(10,20,4).second<<"\n";
    cout<<o.book(20,30,3).second<<"\n";
    auto third=o.book(15,25,2);
    cout<<third.second<<"\n";
    cout<<o.book(16,18,8).second<<"\n";
    o.cancel(third.first);
    cout<<o.book(16,18,8).second<<"\n";
    assert(!o.cancel(third.first) && o.book(16,18,8).first==0);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    record Room(int seats,int id,TreeMap<Integer,Integer> slots){}
    record Booking(int id,int room){}
    record Position(Room room,int start){}
    List<Room> rooms=List.of(new Room(4,1,new TreeMap<>()),
                             new Room(12,2,new TreeMap<>()));
    Map<Integer,Position> index=new HashMap<>();
    int serial;
    Booking book(int s,int e,int people){
        if(s>=0 && s<e && people>0) for(var r:rooms){
            if(r.seats()<people) continue;
            var m=r.slots();
            var next=m.ceilingKey(s);
            var last=m.lowerEntry(s);
            if(next!=null && next<e) continue;
            if(last!=null && last.getValue()>s) continue;
            m.put(s,e);
            index.put(++serial,new Position(r,s));
            return new Booking(serial,r.id());
        }
        return new Booking(0,0);
    }
    boolean cancel(int id){
        var p=index.remove(id);
        if(p==null) return false;
        p.room().slots().remove(p.start());
        return true;
    }
    public static void main(String[] args){
        Plan o=new Plan();
        System.out.println(o.book(10,20,4).room());
        System.out.println(o.book(20,30,3).room());
        var third=o.book(15,25,2);
        System.out.println(third.room());
        System.out.println(o.book(16,18,8).room());
        o.cancel(third.id());
        System.out.println(o.book(16,18,8).room());
        assert !o.cancel(third.id()) && o.book(16,18,8).id()==0;
    }
}
```

```text
1
1
2
0
2
```

## Reading the result

The two ones show endpoint adjacency. Zero represents rejection and the last two shows the freed capacity. C++ orders rooms by the pair of seats and ID. Java stores a preordered list. A production API should distinguish malformed requests from no available room and authorize cancellation against the organizer.

With R rooms and at most M meetings per room, a search costs O(R log(M+2)) plus the booking index insertion. Cancellation locates the room by ID then removes the start in O(log(M+2)) plus index lookup. Space is linear in rooms and reservations. Keep the conflict check and both inserts in one critical section. Multiple service instances need a database constraint or transaction protecting the same range.

## Interview questions

### Why does checking only start equality fail?

A meeting at 15 can overlap one that started at 10. The predecessor end and successor start account for intersections from either direction.

### How do cleanup buffers change the predicate?

Reserve through end plus cleanup time. Display the original meeting end to attendees. Apply the same rule to existing and proposed intervals to avoid inconsistent results.

### How should a recurring booking behave when one week conflicts?

Agree whether partial success is permitted. For all-or-nothing reservations expand a bounded series using the organizer's time zone, lock resources in a stable order and commit only after all occurrences pass validation.

## Revision

An ordered, disjoint calendar turns overlap testing into two comparisons. Separate the choice of room from the identity used to cancel.
