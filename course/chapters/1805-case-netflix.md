{"id": "case-netflix", "p": "system", "g": "Case studies", "title": "Netflix", "level": "Advanced", "tags": ["Choose the next video segment before the buffer runs dry", "Case studies"], "prerequisites": "CDNs, throughput and video segments", "related": ["case-youtube", "hld-cdn", "hld-bandwidth"], "sources": {"Netflix · Open Connect": "https://openconnect.netflix.com/en/", "IETF · RFC8216": "https://www.rfc-editor.org/rfc/rfc8216.html"}, "date": "2027-01-01"}

## Choose the next video segment before the buffer runs dry

A viewer starts an episode over a fast connection, then another device begins a large download. A single high-bitrate file can freeze even while a lower-resolution rendition would play smoothly. Replacing one continuous transfer with aligned segments gives the player repeated opportunities to change quality as network conditions change.

Netflix describes Open Connect as its content delivery network. This hypothetical interview design uses segmented adaptive streaming and an illustrative player policy. The HLS specification supplies a public model for playlists and variants. The policy, bitrates, routing choices and thresholds below do not describe a proprietary Netflix player. Focus on video on demand, startup latency and uninterrupted playback. Live broadcasting and content licensing protocols are separate designs.

```dot
"Single distant origin" -> "Fixed high bitrate"
"Fixed high bitrate" -> "Link slows"
"Link slows" -> "Buffer empties"
```

## Split playback control from media delivery

An offline pipeline encodes each title into aligned representations with suitable switching boundaries. Store `segment(title,version,rendition,index,duration,objectKey)`. Publish a versioned manifest only after validation. Pre-position popular segments near demand and let regional caches fill less popular titles on demand. Immutable paths prevent mixing two encodes under one cache key.

`POST /playbacks` checks the viewer's entitlement and returns an authorized manifest location and routing information. The player requests segments from a nearby edge, measures transfer time and tracks playable seconds. A separate `PUT /progress` records a versioned checkpoint for resume. Losing that update should not interrupt playback. Limit the lifetime of media grants and avoid logging protected URLs.

The player estimates sustainable throughput from completed transfers. Apply a safety margin, start conservatively and cap bitrate when little buffer remains. Aggressively upgrading on a single fast sample can create oscillation. A quality decision must account for the size of the next segment and the time until playback reaches it.

```dot
"Playback service" -> "Authorized manifest"
"Authorized manifest" -> "Player"
"Nearby edge" -> "Player" [label="segments"]
"Origin" -> "Nearby edge" [label="miss"]
"Player" -> "Buffer and throughput"
"Buffer and throughput" -> "Next quality"
```

## Worked example

At 100,000 concurrent viewers averaging 4 Mb/s, edge traffic is 400 Gb/s. A 95% byte hit ratio leaves around 20 Gb/s of origin traffic, ignoring retries and protocol overhead. A two-hour title with combined renditions totaling 12 Mb/s needs roughly 10.8 GB. Four-second segments generate 25,000 requests/s if starts are spread evenly.

A four-second segment at 4 Mb/s contains 16 megabits. At 2 Mb/s it needs eight seconds to download. Starting with six playable seconds causes a two-second stall. The program compares a fixed quality with a conservative adaptive policy on the same sequence of per-segment link capacities.

## Implementation

Save as `case-netflix.py` and run `python case-netflix.py` with Python 3.11 or newer.

```python
def play(capacities, adaptive):
    choices = (1, 2, 4)
    estimate = 4
    buffer = 6
    stalled = 0
    selected = []
    for capacity in capacities:
        if capacity <= 0:
            raise ValueError("positive link required")
        budget = estimate * 0.75
        bitrate = max((b for b in choices if b <= budget), default=1)
        if buffer < 5:
            bitrate = 1
        if not adaptive:
            bitrate = 4
        selected.append(bitrate)
        bits = 4 * bitrate
        seconds = bits / capacity
        stalled += max(0, seconds - buffer)
        buffer = max(0, buffer - seconds) + 4
        estimate = min(estimate * 1.5, bits / seconds)
    return selected, round(stalled, 2)

link = [6, 6, 2, 1, 2, 6]
fixed, adaptive = play(link, False), play(link, True)
print("fixed", fixed)
print("adaptive", adaptive)
assert adaptive[1] < fixed[1]
assert play([2], False)[1] == 2
```

```text
fixed ([4, 4, 4, 4, 4, 4], 15.33)
adaptive ([2, 4, 4, 1, 1, 1], 0)
```

## Reading the result

The adaptive player initially spends less bandwidth, building a reserve. Its estimate lags the sudden drop, so it can still stall. The next decision reacts to the lower throughput and smaller buffer. Each step compares a small ladder of k representations in O(k) time. Real segment sizes vary and the same sequence of capacities per segment approximates a link whose conditions change with wall time.

Monitor time to first frame, stall time per viewing hour, quality switches and edge misses by network class. A fallback edge can help a regional outage but may overload the origin during a widespread failure. Offline downloads trade device storage for independence from changing playback bandwidth.

## Interview questions

### Why align segment boundaries across qualities?

The player must resume at the same point in the timeline with a decodable segment after switching representations. Misalignment risks gaps or repeated frames.

### Can a high request hit ratio hide heavy origin traffic?

Large uncached segments may account for most bytes while many small requests hit. Compare byte and request hit ratios separately.

### How would you handle a synchronized premiere?

Pre-position the opening segments, reserve playback authorization capacity, coalesce cache fills and measure startup errors separately from steady-state streaming.

## Revision

Authorize playback centrally, serve immutable segments near viewers and adapt using both recent throughput and available playback time.
