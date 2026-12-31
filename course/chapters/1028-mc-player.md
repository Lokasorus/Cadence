{"id": "mc-player", "p": "lld", "g": "Machine coding", "title": "Music streaming", "level": "Intermediate", "tags": ["Keep a playback queue consistent across delayed callbacks", "Machine coding"], "prerequisites": "State transitions, event callbacks and queue ordering", "related": ["pattern-state", "pattern-command"], "sources": {"LLD repository · lecture 18": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2018", "Design Spotify Premium | System Design - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/design-spotify-premium-system-design/"}, "date": "2026-12-31"}

## Keep a playback queue consistent across delayed callbacks

A player starts a track. The listener taps Next, then a completion callback from the old decoder arrives. If the callback blindly advances the queue, the player skips the new selection. Checking the track ID helps until the listener queues the same track twice. Each playback attempt needs its own identity.

Separate the catalog entry from an occurrence in a queue and from an attempt to play that occurrence. A catalog entry describes one track. An occurrence is a position in an ordered listening session. An attempt begins whenever the controller starts a new decoder or restarts the current position. The controller here operates on integer metadata alone. An actual streaming application would connect the controller to a buffer and decoder through an adapter.

## Define event ownership

The fixed queue starts idle. Play selects the first entry when idle, resumes a paused entry or does nothing when already playing. Pause preserves the current attempt. A manual skip starts the next entry even if repeat-one is active. A valid natural end restarts the current entry in repeat-one mode and otherwise advances. At the end return to idle. Play from idle starts a fresh pass.

Every new attempt increments a generation counter. Bind that number to the adapter callback when the attempt begins. The controller accepts completion only from its active generation while playing. In this contract pause suspends the decoder and any completion during suspension must be reported again on resume if still relevant.

```dot
"Idle" -> "Playing 8 / token 1"
"Playing 8 / token 1" -> "Playing 8 / token 2" [label="skip"]
"Playing 8 / token 2" -> "Stay on token 2" [label="end 1"]
"Playing 8 / token 2" -> "Playing 5 / token 3" [label="end 2"]
"Playing 5 / token 3" -> "Playing 5 / token 4" [label="repeat"]
```

## Worked example

Load 8, 8 and 5. Play and skip once. The catalog ID is unchanged but generation advances from 1 to 2. Deliver completion for 1 and verify that 8 remains selected. Pause and resume without changing generation. End 2 to reach 5. Enable repeat-one and end 3. The controller now reports track 5 under generation 4. A manual skip still clears the selection.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <vector>
#include <cassert>
using namespace std;
class Player {
    vector<int> q;
    int pos=-1, generation=0;
    bool playing=false,repeat=false;
    void start(int i){
        playing=i>=0 && i<int(q.size());
        pos=playing?i:-1;
        if(playing) ++generation;
    }
public:
    explicit Player(vector<int> ids):q(ids){}
    void play(){if(pos<0) start(0); else playing=true;}
    void pause(){playing=false;}
    void skip(){if(pos>=0) start(pos+1);}
    void loop(bool b){repeat=b;}
    void ended(int token){
        if(playing && token==generation) start(repeat?pos:pos+1);
    }
    int track() const {return pos<0?-1:q[pos];}
    int token() const {return generation;}
};
int main(){
    Player p({8,8,5});
    p.play(); int old=p.token();
    p.skip(); p.ended(old);
    cout<<p.track()<<" "<<p.token()<<"\n";
    p.pause(); p.ended(2); p.play();
    assert(p.token()==2);
    p.ended(2); p.loop(true); p.ended(3);
    cout<<p.track()<<" "<<p.token()<<"\n";
    p.skip();
    cout<<p.track()<<"\n";
    Player empty({});
    empty.play();
    assert(empty.track()==-1);
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    final List<Integer> q;
    int pos=-1,generation;
    boolean playing,repeat;
    Plan(List<Integer> ids){q=List.copyOf(ids);}
    void start(int i){
        playing=i>=0 && i<q.size();
        pos=playing?i:-1;
        if(playing) generation++;
    }
    void play(){if(pos<0) start(0); else playing=true;}
    void pause(){playing=false;}
    void skip(){if(pos>=0) start(pos+1);}
    void loop(boolean b){repeat=b;}
    void ended(int token){
        if(playing && generation==token) start(repeat?pos:pos+1);
    }
    int track(){return pos<0?-1:q.get(pos);}
    public static void main(String[] args){
        var p=new Plan(List.of(8,8,5));
        p.play(); int old=p.generation;
        p.skip(); p.ended(old);
        System.out.println(p.track()+" "+p.generation);
        p.pause(); p.ended(2); p.play();
        assert p.generation==2;
        p.ended(2); p.loop(true); p.ended(3);
        System.out.println(p.track()+" "+p.generation);
        p.skip();
        System.out.println(p.track());
        var empty=new Plan(List.of());
        empty.play();
        assert empty.track()==-1;
    }
}
```

```text
8 2
5 4
-1
```

## Reading the result

The printed pairs distinguish repeated content from a repeated attempt. Minus one represents no selection. The list uses nonnegative IDs and stays fixed during a session. Initial copying consumes O(n) time and space. Each command and completion costs O(1). A dynamic queue benefits from stable occurrence IDs because inserting before the current index otherwise changes what that index denotes.

Serialize commands and callbacks on the same event loop. Capture the generation when starting the adapter. Reading the latest generation only when a callback arrives defeats the check. Bound the lifetime of integer counters or use larger session-scoped identities. A stale decoder can still consume bandwidth, so cancel its pending segment requests separately.

## Interview questions

### Should a pause issue a new generation?

Here pause preserves a decoder and its position. A platform that destroys and rebuilds its decoder on resume needs a new generation and a saved offset.

### Where would shuffle belong?

Give a traversal strategy a permutation of occurrence IDs. Preserve the current occurrence and retain a history for Previous. Picking a fresh random index on every button press allows unexpected repeats.

### How would buffering affect this controller?

Separate the user's desired state from the adapter's observed state. A ready event should start playback only if its attempt is current and the user still wants play. Track time to first playback, stalls and cancelled downloads independently.

## Revision

A track can occur twice and an occurrence can play twice. Tag asynchronous events with the exact playback attempt they describe.
