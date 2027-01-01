from business import business

data = business()
from heapq import heappop,heappush
completed = [r["handle_min"] for r in data["support"] if r["handle_min"] is not None]
assert len(completed)==5 and sum(completed)==65

def simulate(arrivals,service,agents):
    if agents<1 or arrivals!=sorted(arrivals) or len(arrivals)!=len(service):
        raise ValueError("invalid queue")
    pool = [0]*agents
    waits = []
    for t,length in zip(arrivals,service):
        start = max(t,heappop(pool))
        waits.append(start-t)
        heappush(pool,start+length)
    return waits,max(pool)

for n in [1,2,3]:
    waits,end = simulate([0,2,4,6,8],completed,n)
    print(n,waits,end,sum(w<=10 for w in waits))
assert simulate([0,2,4,6,8],completed,2)==([0,0,4,8,15],34)
assert simulate([],[],1)==([],0)
try:
    simulate([0],[10],0)
except ValueError as e:
    print(e)
else:
    raise AssertionError("no agents")
