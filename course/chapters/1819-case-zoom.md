{"id": "case-zoom", "p": "system", "g": "Case studies", "title": "Zoom", "level": "Advanced", "tags": ["Select video layers that fit each participant's link", "Case studies"], "prerequisites": "Media bitrates, real-time transport and congestion control", "related": ["hld-transport", "hld-bandwidth", "hld-latency"], "sources": {"IETF · RFC7667": "https://www.rfc-editor.org/rfc/rfc7667.html", "WebRTC · Getting started": "https://webrtc.org/getting-started/overview"}, "date": "2027-01-01"}

## Select video layers that fit each participant's link

A six-person seminar works on a fast campus network. A student joins over a weak mobile link. Sending every camera at full quality overwhelms that receiver. Asking every sender to encode a separate stream for every other participant increases uplink demand on the devices least able to afford it.

This hypothetical Zoom-style architecture uses a selective forwarding unit, or SFU, following common real-time media topologies. The public RTP and WebRTC references explain the underlying concepts. The layer policy is an interview design. The implementation chooses rates for fictional video sources and does not capture or transmit media. Recording, webinars and transcription require separate policy and capacity planning.

```dot
"Speaker" -> "Participant B"
"Speaker" -> "Participant C"
"Speaker" -> "Participant D"
"Participant B" -> "Participant C"
"Participant B" -> "Participant D"
"Participant C" -> "Participant D"
```

## Separate meeting control from media forwarding

`POST /meetings/M/join` validates the participant, meeting rules and current admission state. Store `participant(meeting,user,role,connectionGeneration)`. A signaling service exchanges session capabilities and transport information. The media plane uses an established real-time stack with protected transport and connectivity negotiation. A control service handles mute policy, room membership and subscription changes independently of high-rate media packets.

In a mesh each participant sends to peers. An SFU receives streams from publishers and forwards selected layers to each subscriber, usually avoiding full decode and re-encode. Simulcast supplies several encodings at different rates. A mixing server instead produces a composite stream and spends more server compute. Media confidentiality and access to recording must be defined for the chosen architecture. Protected links alone do not establish end-to-end confidentiality through a media processor.

Estimate each subscriber's available rate from transport feedback. Reserve audio and overhead first. Allocate a base video layer to the active speaker and then visible tiles. Upgrade the speaker when spare capacity exists. Add hysteresis so one favorable sample does not trigger frequent changes.

```dot
"Publisher layers" -> "SFU"
"SFU" -> "Mobile speaker only"
"SFU" -> "Desktop gallery"
"Receiver feedback" -> "Layer allocator"
"Layer allocator" -> "SFU"
```

## Worked example

Six participants in a full mesh each publishing 1 Mb/s per peer need 5 Mb/s of uplink each. In this SFU example each publisher sends 150, 450 and 900 kb/s video layers, totaling 1.5 Mb/s uplink. Six publishers give 9 Mb/s inbound. If each subscriber receives one 900 kb/s speaker and four 150 kb/s tiles, aggregate SFU video egress is also 9 Mb/s. A 200 ms buffer at that aggregate rate holds about 225 KB of payload before overhead.

The program uses a 100 kb/s reserve for one subscriber's audio and overhead. It prioritizes base coverage and then upgrades the first stream. The example assumes the reserve can cover the required audio mix and that rates are estimates.

## Implementation

Save as `case-zoom.py` and run `python case-zoom.py` with Python 3.11 or newer.

```python
def allocate(capacity, ordered, reserve=100):
    if capacity < reserve:
        return "insufficient", {}
    spare = capacity - reserve
    chosen = {}
    for source in dict.fromkeys(ordered):
        if spare < 150:
            break
        chosen[source] = 150
        spare -= 150
    for source in chosen:
        for rate in (450, 900):
            extra = rate - chosen[source]
            if extra > spare:
                break
            chosen[source] = rate
            spare -= extra
    assert sum(chosen.values()) + reserve <= capacity
    return "video" if chosen else "audio", chosen

visible = ["speaker", "B", "C", "D", "E"]
for budget in (80, 180, 400, 1600):
    print(budget, allocate(budget, visible))
assert allocate(1600, visible)[1]["speaker"] == 900
assert allocate(180, visible)[0] == "audio"
```

```text
80 ('insufficient', {})
180 ('audio', {})
400 ('video', {'speaker': 150, 'B': 150})
1600 ('video', {'speaker': 900, 'B': 150, 'C': 150, 'D': 150, 'E': 150})
```

## Reading the result

At 400 kb/s the video allowance is 300, enough for two base layers. At 1,600 the five base layers use 750 and the remaining 750 raises the speaker to 900. Below the reserve the program reports insufficient capacity. The greedy scan takes O(nk) work for n visible streams and k layers. It does not globally optimize perceived quality.

Measure audio gaps, packet loss, retransmissions, join delay and frame freezes by network class. On SFU failure renegotiate against a replacement with fresh membership checks. Keep media access restricted and make recording decisions explicit. Small two-party calls may benefit from direct peer connectivity where network policy permits.

## Interview questions

### Why reserve audio first?

Intelligible conversation is often more important than every video tile. Preserving audio can keep a low-bandwidth participant in the meeting.

### Does an SFU eliminate bandwidth cost?

It moves much of the fan-out burden from devices to the server. Egress still grows with selected subscriptions and media rates.

### How would a meeting with hundreds of listeners change placement?

Limit visible publishers, prioritize active speakers and consider regional forwarding layers. Measure extra hop latency against long-distance bandwidth savings.

## Revision

Budget each receiver independently, distinguish signaling and media planes and quantify ingress, egress and buffering before choosing a topology.
