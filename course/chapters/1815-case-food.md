{"id": "case-food", "p": "system", "g": "Case studies", "title": "Swiggy and Zomato", "level": "Advanced", "tags": ["Assign a courier against the food-ready time", "Case studies"], "prerequisites": "Spatial retrieval, temporal constraints and reservation states", "related": ["case-uber", "case-maps", "hld-saga"], "sources": {"Google Maps Platform · Route optimization overview": "https://developers.google.com/maps/documentation/route-optimization/overview", "Google Maps Platform · Compute Routes": "https://developers.google.com/maps/documentation/routes/overview", "H3 · Introduction": "https://h3geo.org/docs/"}, "date": "2027-01-01"}

## Assign a courier against the food-ready time

An order takes twelve minutes to prepare. The closest courier can reach the kitchen in two minutes and would wait ten. A second courier can arrive in eleven minutes and might deliver at exactly the same time while leaving the first courier available elsewhere. Nearest-driver matching alone ignores the restaurant's preparation clock.

This hypothetical Swiggy and Zomato interview case handles one pickup and drop per courier. Public routing references inform the travel and assignment concepts. The objective, weights and service contracts are illustrative. The design considers prep estimates, courier availability, customer deadlines and stale assignments. Restaurant discovery, payroll and payment settlement are separate problems.

```dot
"Order placed" -> "Nearest courier"
"Nearest courier" -> "Arrival at minute 2"
"Kitchen" -> "Ready at minute 12"
"Arrival at minute 2" -> "Ten minutes waiting"
"Ready at minute 12" -> "Ten minutes waiting"
```

## Estimate arrival and readiness on the same clock

`POST /orders` records `order(id,restaurant,drop,readyAt,deadline,state,revision)` after the restaurant's acceptance policy is satisfied. A restaurant can revise its preparation estimate. A location service indexes currently available couriers and records observation age. Retrieve nearby candidates, eliminate stale locations and incompatible vehicles, then estimate road travel time to the restaurant and from pickup to drop.

For each candidate, pickup time is the later of courier arrival and food readiness. Delivery adds handoff and drop travel. Score late minutes more heavily than idle time and define how long prepared food may wait. This is a policy choice. Recompute against the current revision before committing `assignment(order,courier,epoch,until)`. Both the courier and order require conditional claims. A late response for an older revision cannot silently replace the current trip.

`GET /orders/{id}` shows a bounded ETA range and status. Keep exact location details available only to the parties and services that require them. Separate slow-changing order history from transient courier locations and use idempotent events to notify the kitchen, courier and customer.

```dot
"Kitchen estimate" -> "Feasible pickup time"
"Courier route" -> "Feasible pickup time"
"Feasible pickup time" -> "Delivery and waiting costs"
"Delivery and waiting costs" -> "Rank candidates"
"Rank candidates" -> "Check order revision"
"Check order revision" -> "Reserve courier"
```

## Worked example

Assume 2,000 orders/s at peak, each with 20 shortlisted couriers. That is 40,000 candidate comparisons/s. An individual 500-byte route response per pair would transfer 20 MB/s before requests. Batch route matrices where possible and reuse estimates only within their location and departure validity. At 1 KB per order and two million orders/day, one month of base order records takes 60 GB before events.

The program uses integer minutes from order acceptance. The promised deadline is minute 25. Handoff takes two minutes and travel to the customer takes eight. A late minute costs eight points, an idle minute one and a minute of prepared food waiting two. The same candidate set is reconsidered when preparation finishes earlier.

## Implementation

Save as `case-food.py` and run `python case-food.py` with Python 3.11 or newer.

```python
from dataclasses import dataclass

@dataclass(frozen=True)
class Courier:
    name: str
    arrival: int
    age_seconds: int

def choose(couriers, ready, deadline):
    results = []
    for courier in couriers:
        if courier.age_seconds > 30:
            continue
        pickup = max(courier.arrival, ready)
        delivery = pickup + 2 + 8
        idle = pickup - courier.arrival
        food_wait = pickup - ready
        if food_wait > 5:
            continue
        late = max(0, delivery - deadline)
        cost = 8 * late + idle + 2 * food_wait
        results.append((cost, delivery, courier.name))
    return min(results, default=None)

fleet = [Courier("near", 2, 5), Courier("timed", 11, 8),
         Courier("far", 16, 3), Courier("old", 12, 90)]
for ready in (12, 4):
    print("ready", ready, choose(fleet, ready, 25))
assert choose(fleet, 12, 25) == (1, 22, "timed")
assert choose(fleet, 4, 25) == (2, 14, "near")
assert choose([fleet[-1]], 12, 25) is None
```

```text
ready 12 (1, 22, 'timed')
ready 4 (2, 14, 'near')
```

## Reading the result

At minute twelve the near courier would spend ten minutes waiting and the timed courier just one. Both could deliver at 22. The stale position looks perfect but is ineligible. An earlier ready time makes the near courier preferable. The scan uses linear work and storage in candidates. Track only the best tuple for constant auxiliary space.

A single-order greedy choice can starve another restaurant or repeatedly disadvantage one courier. Evaluate regional batching, assignment fairness and customer delay together. Measure kitchen prediction error, courier idle time, late deliveries and expired offers. After pickup, reassignment requires a controlled handoff because physical custody has changed.

## Interview questions

### Why can a faster courier arrival fail to improve delivery?

Pickup cannot occur before the food is ready. An earlier arrival can increase idle time without changing departure.

### What if the restaurant changes its estimate during matching?

Compare the saved order revision at assignment time. Recompute when a material change invalidates the score and notify affected participants.

### How would you extend this to two deliveries on one route?

Enumerate feasible pickup and drop sequences with each pickup before its own drop. Check capacity and individual deadlines before optimizing total travel, and bound the search as stops grow.

## Revision

Combine road time and preparation time explicitly. Filter stale locations, account for waiting on both sides and confirm against current order and courier state.
