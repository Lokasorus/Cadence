{"id": "physical", "p": "book", "g": "Networks", "title": "Physical layer", "level": "Beginner", "tags": ["Symbols, bit rate and distance", "Networks"], "prerequisites": "Bits, bytes and distance", "related": ["link-layer", "net-basics"], "sources": {"Computer Network Tutorial - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-tutorials/", "Quality of Service and Multimedia - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/computer-network-quality-of-service-and-multimedia/"}, "date": "2026-12-31"}

## Symbols, bit rate and distance

The physical layer carries information as measurable changes in voltage, light or radio signals. A symbol is one signaling interval with a choice among distinguishable states. A binary alphabet carries one bit per symbol. Four equally usable states can encode two bits per symbol. The symbol rate in baud and the bit rate therefore need not be equal.

More states can increase raw bit rate without increasing symbol rate, but close signal levels are harder to distinguish in noise. Real systems spend part of the raw capacity on coding, synchronization and error recovery. The resulting payload rate is lower than the raw line rate.

Transmission time depends on how long it takes to put the bits on the medium. Propagation time depends on path length and signal speed. The last bit must undergo both. A smaller packet shortens only the transmission term.

```dot
"Bits" -> "Group into symbols" -> "Signal over medium" -> "Sample symbols" -> "Recover bits"
```

## Worked example

At one million symbols per second with four states, raw rate is 2 Mbit/s. Sending 1,000 bytes takes 4 ms before overhead. At an assumed speed of 200,000 km/s, 600 km adds 3 ms. The first bit reaches the far end after roughly 3 ms and the last after roughly 7 ms.

## Implementation

Save as `physical.py` and run `python physical.py` with Python 3.11 or newer.

```python
def timings(byte_count,baud,bits_per_symbol,km):
    rate = baud*bits_per_symbol
    transmit = 1000*byte_count*8/rate
    propagate = 1000*km/200000
    return transmit,propagate,transmit+propagate

for bits in [1,2,4]:
    print(bits,timings(1000,1_000_000,bits,600))
assert timings(1000,1_000_000,2,600)==(4,3,7)
```

```text
1 (8.0, 3.0, 11.0)
2 (4.0, 3.0, 7.0)
4 (2.0, 3.0, 5.0)
```

## Reading the result

The table changes only bits per symbol. Doubling from two to four halves the serialization time to 2 ms. The path still contributes 3 ms, so total time falls from 7 to 5 ms. The arithmetic costs constant time. Treating all symbol choices as equally reliable is an idealization. A real link can lower its modulation rate when conditions worsen.

## Interview questions

### Is frequency bandwidth the same as bit rate?

Frequency bandwidth is measured in hertz. Achievable information rate depends on signal bandwidth, coding and noise among other factors.

### Why might a short wireless hop have high delay?

Medium contention, retransmissions and power-saving behavior can overwhelm its tiny propagation delay. Separate time waiting for access from time traveling.

### What changes on a long submarine link?

Propagation establishes a latency floor even with huge line capacity. Caching near the consumer or reducing round trips can improve response where raising bit rate barely helps.

## Revision

Convert symbols to raw bits, subtract overhead when known and add propagation separately. Name all units before multiplying.
