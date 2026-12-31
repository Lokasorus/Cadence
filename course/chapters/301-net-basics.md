{"id": "net-basics", "p": "book", "g": "Networks", "title": "Network fundamentals", "level": "Beginner", "tags": ["Why a fast connection can feel slow", "Networks"], "prerequisites": "Bytes and elapsed time", "related": ["physical", "topology"], "sources": {"Quality of Service and Multimedia - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-quality-of-service-and-multimedia/", "Computer Network Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/"}, "date": "2026-12-31"}

## Why a fast connection can feel slow

A chapter downloads quickly but takes half a second to begin. The time until the first byte and the rate after it arrives measure different parts of the path. Bandwidth describes a rate ceiling. Throughput describes a measured rate. Goodput counts useful application content after overhead and retransmissions.

A sender serializes bits onto a link. The signal travels, waits in queues and is processed by devices along the path. A store-and-forward device may need the full packet before sending it onward. Multiple packets can occupy different links concurrently. For a long stream the slowest shared stage limits sustained throughput, while the first packet pays the delay at each hop.

Use a consistent unit convention. A megabit per second means one million bits per second here. A MiB contains 1,048,576 bytes. Multiply bytes by eight before dividing by a bit rate.

```dot
"Source" -> "100 Mbit/s access" -> "20 Mbit/s bottleneck" -> "Receiver"
```

## Worked example

One thousand bytes require 0.08 ms to serialize on the first link and 0.4 ms on the second. Add 2 and 8 ms of propagation. Ignoring processing and queues, the first packet completes at 10.48 ms. Each additional equal packet can emerge every 0.4 ms when the bottleneck stays busy.

## Implementation

Save as `net-basics.py` and run `python net-basics.py` with Python 3.11 or newer.

```python
def last_arrival_ms(packets,size,rates,delays):
    assert packets >= 1 and len(rates)==len(delays)>0
    serial = [size*8/(rate*1000) for rate in rates]
    first = sum(serial)+sum(delays)
    return first+(packets-1)*max(serial)

for n in [1,2,101]:
    print(n,round(last_arrival_ms(n,1000,[100,20],[2,8]),2))
assert round(last_arrival_ms(101,1000,[100,20],[2,8]),2)==50.48
```

```text
1 10.48
2 10.88
101 50.48
```

## Reading the result

The first arrival adds every stage. The steady interval uses the largest serialization time. This O(links) calculation assumes equal packets, continuous sending and no competing traffic. A protocol that waits for a reply before every packet cannot achieve the same overlap. On a high-delay path it may leave the link idle for most of each exchange.

## A second case · Throughput, latency and jitter

Bandwidth limits how many bits can enter a link each second. Latency includes time spent transmitting, propagating, waiting in queues and processing. Jitter measures variation in arrival timing. A faster access link can shorten serialization but cannot remove propagation across a long physical route.

At 10 million bits per second, 1500 bytes take 12000/10000000 seconds to transmit. With five equal packets ahead, the queue adds 6 ms. Adding 1.2 ms for this packet and 10 ms propagation gives 17.2 ms one way.

A playback buffer can absorb jitter but adds delay. Interactive games often tolerate less buffering than video players.

## Interview questions

### What distinguishes latency from jitter?

Latency is the delay for an observation. Jitter describes how that delay or arrival spacing varies. An audio player may absorb variation using a buffer while increasing playback delay.

### Does doubling the first link double throughput?

The 20 Mbit/s stage still limits delivery. Only the first-link component of the first packet's delay shrinks.

### How much data fills a 20 Mbit/s path with 100 ms RTT?

The bandwidth-delay product is 2 million bits, or 250,000 bytes. A sender restricted to far fewer unacknowledged bytes may underuse the path.

## Revision

Add delays for the first packet. Use the limiting service rate for the long stream. Distinguish useful payload from wire traffic.
