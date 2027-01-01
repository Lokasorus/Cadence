{"id": "mern-quotas", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Rate limits and quotas", "level": "Advanced", "tags": ["Separate short bursts from a daily export budget", "Identity and production backend"], "prerequisites": "Middleware ordering and atomic resource checks", "related": ["mern-middleware", "mern-atomic"], "sources": {"Configuration - express-rate-limit": "https://express-rate-limit.mintlify.app/reference/configuration", "GitHub - express-rate-limit/express-rate-limit: Basic rate-limiting middleware": "https://github.com/express-rate-limit/express-rate-limit", "429 Too Many Requests - HTTP | MDN": "https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Status/429"}, "date": "2027-01-01", "project": true}

## Separate short bursts from a daily export budget

A learner requests five exports within seconds and another requests five over a day. Both consume the same daily allowance but create different immediate loads. One counter cannot express both policies accurately. A rate limit bounds attempts in a time window. A quota tracks consumption of a scarce resource over a separate accounting period.

The demonstration gives each synthetic learner two requests per one-minute window and one successful export per UTC day. The route first establishes identity through a server-owned fixture, then applies express-rate-limit, then evaluates the daily budget. A rejected daily request still counts as an attempt at the first layer. This is an explicit choice about what each counter measures.

## Return a useful reason

Use a 429 response with a stable reason code for both policies and a Retry-After value indicating when a client can try again. The middleware provides the short-window response. The daily layer computes seconds until the next UTC day. Round up to avoid advertising a retry before the actual boundary. The lab freezes the accounting clock and lets the middleware use its normal clock.

```dot
"Export request" -> "Minute counter" [label="per learner"]
"Minute counter" -> "Burst 429" [label="third attempt"]
"Minute counter" -> "Daily quota" [label="within rate"]
"Daily quota" -> "Daily 429" [label="already consumed"]
"Daily quota" -> "Create export" [label="reserve unit"]
```

## Worked example

Start the daily clock at 23:59:30 UTC. Learner A's first export succeeds. The second attempt arrives within the short-window allowance but the daily unit is gone, leaving 30 seconds until reset. The third is rejected at the earlier rate layer. B receives an independent budget. Move the accounting clock across midnight and B's second request can consume the next day's allowance.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-quotas`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
daily wait 30 seconds
burst 429 units 3
```

## Reading the result

Swapping the layers can hide the burst signal because the quota may reject before the rate limiter records an attempt. The response body lets a UI explain whether to wait briefly or until the next allowance. Crossing midnight changes only the synthetic daily key, not the actual middleware clock.

Both stores are process-local and the exercise treats export creation as immediate. A production fleet needs coordinated counters, expiry of old buckets and atomic quota reservations. Slow background jobs require a policy for refunding failed work. Protect unauthenticated entry points separately and do not trust a client-supplied identity.

## Interview questions

### Why use the account as the quota key?

The product sells capacity per learner. Shared network addresses do not represent individual learners. A separate network-level safeguard can cover traffic before account identification.

### Can a fixed window allow a sharp burst at its edge?

Requests can cluster at the end of one window and the beginning of another. If smoothness matters, compare a sliding window or token bucket with the same average allowance.

### How would a retry avoid spending twice?

Assign a stable export operation ID and store its reservation and outcome together. A repeated request for the same operation can reuse the existing result while still counting toward an attempt-based rate limit.

## Revision

Define the measured unit, key and clock for every limit. Test short-window exhaustion, daily rollover and independent learners. Coordinate counters across instances.
