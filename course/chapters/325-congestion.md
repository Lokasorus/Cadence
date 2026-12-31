{"id": "congestion", "p": "book", "g": "Networks", "title": "Congestion control", "level": "Advanced", "tags": ["Responding to a shared bottleneck", "Networks"], "prerequisites": "Flow control and round-trip time", "related": ["flow", "udp"], "sources": {"Congestion Control in Computer Networks - GeeksforGeeks": "https://www.geeksforgeeks.org/computer-networks/congestion-control-in-computer-networks/", "IETF · RFC 5681": "https://www.rfc-editor.org/rfc/rfc5681.html", "IETF · RFC 8085": "https://www.rfc-editor.org/rfc/rfc8085.html"}, "date": "2026-12-31"}

## Responding to a shared bottleneck

Two receivers may have plenty of memory while their senders overload a shared router. A growing queue increases latency and can overflow. Congestion control adjusts the amount of traffic entering the network using evidence such as acknowledgements, losses or explicit congestion signals. Flow control separately protects the receiver.

In a simplified Reno-style explanation, slow start grows the congestion window rapidly as acknowledgements arrive. Near a threshold, congestion avoidance increases more gradually, approximately one full segment per round trip under ideal conditions. Loss detected through duplicate acknowledgements can lead to fast retransmit and recovery. A retransmission timeout generally calls for a more conservative restart.

Implementations use different algorithms, including loss-based and model-based designs. The following trace is a round-level illustration of additive increase and multiplicative decrease. It deliberately omits slow start and per-ACK recovery details.

```dot
"Send within window" -> "Observe feedback"
"Observe feedback" -> {"Successful round · add one" "Loss event · reduce window"}
{"Successful round · add one" "Loss event · reduce window"} -> "Send within window"
```

## Worked example

Begin with eight segments in congestion avoidance. Three successful rounds give 9, 10 and 11. A loss event halves the model window, rounding down to 5. Two more clean rounds grow to 7. With 1,000-byte segments and a 100 ms round trip, seven outstanding segments support a rough upper rate of 70,000 bytes per second if no other limit binds.

## Implementation

Save as `congestion.py` and run `python congestion.py` with Python 3.11 or newer.

```python
def trace(window,events):
    result = [window]
    for event in events:
        if event=="ok":
            window += 1
        elif event=="loss":
            window = max(2,window//2)
        else:
            raise ValueError(event)
        result.append(window)
    return result

windows = trace(8,["ok"]*3+["loss"]+["ok"]*2)
print(windows)
print(int(windows[-1]*1000/0.1))
assert windows==[8,9,10,11,5,6,7]
```

```text
[8, 9, 10, 11, 5, 6, 7]
70000
```

## Reading the result

The event loop takes O(rounds) time and stores every window for inspection. Constant state suffices for the current allowance. The drop is deliberately larger than a single increment so that queues can drain. A rate derived from window divided by RTT is an upper estimate under stable conditions. Recovery, delayed acknowledgements and a smaller advertised receive window can lower it.

## Interview questions

### Why does a larger queue not solve persistent overload?

If input exceeds service capacity continuously, a larger queue eventually fills too. Before dropping packets it can create substantial extra delay.

### Why might a loss occur without congestion?

A wireless transmission error can drop data even with a short queue. Loss-based senders can therefore react to signals that have several possible causes.

### Does UDP avoid the congestion problem?

UDP does not provide a built-in congestion controller. Applications still share network capacity and need appropriate rate adaptation or a transport that supplies it.

## Revision

Separate receiver protection from network protection. Specify the congestion algorithm, the feedback event and the units of the window before calculating a rate.
