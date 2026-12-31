{"id":"subnets","p":"book","g":"Networks","title":"Subnetting and CIDR","level":"Beginner","tags":["IPv4","subnet mask","addressing"],"prerequisites":"Binary place values and powers of two","related":["round-robin"],"sources":{"GeeksforGeeks · CIDR":"https://www.geeksforgeeks.org/computer-networks/classless-inter-domain-routing-cidr/","Python · ipaddress":"https://docs.python.org/3/library/ipaddress.html","RFC 3021 · Point-to-point links":"https://www.rfc-editor.org/rfc/rfc3021.html"},"date":"2026-12-31"}

## What the slash tells a router

An IPv4 address contains 32 bits. A prefix such as /26 says that the leading 26 bits are fixed for the block. The six remaining bits can take 64 distinct values. A whole group of destinations can therefore share a single routing entry. A useful analogy is a postal route that identifies the street first and the door second. With CIDR the boundary between those parts can fall within a byte.

Writing the length as a mask makes the boundary visible. The first 26 bits of the mask are ones. The remaining six are zeros. The last byte is binary 11000000, or 192. That gives 255.255.255.192. Applying bitwise AND to an address and its mask keeps the prefix and clears the host portion.

## Worked example

For a machine configured as 192.0.2.141/26, find the subnet, broadcast address and usable host range. The first three bytes are entirely fixed. Work on the last byte.

```text
141      10001101
192      11000000
AND      10000000 = 128
all ones 10111111 = 191  (host part only)
```

The network is 192.0.2.128/26. The conventional broadcast address is 192.0.2.191. That leaves addresses .129 through .190 for 62 hosts on an ordinary broadcast LAN. An address ending in .192 is the start of the next block. A frequent off-by-one error is to add 64 to the base and use that as the broadcast address. Counting starts at offset zero, so the last offset is 63.

```dot
"192.0.2.0/24" -> {"First half /25" "Second half /25"}
"First half /25" -> {".0 to .63" ".64 to .127"}
"Second half /25" -> {".128 to .191" ".192 to .255"}
".128 to .191" [fillcolor="#c4efd9"]
```

## Planning unequal subnets

Now partition the same /24 for three rooms containing 100, 50 and 20 devices. Reserve one extra usable address per room for a gateway. Choose the smallest power of two that covers the devices, gateway and two conventional reserved addresses. Place the largest block first so subsequent allocations stay aligned.

|Room|Needed with gateway|Prefix|Addresses|Usable range|
|---|---:|---|---:|---|
|A|101|/25|128|.1 to .126|
|B|51|/26|64|.129 to .190|
|C|21|/27|32|.193 to .222|

The remaining .224 through .255 form a spare /27. A /26 cannot start at .160 even though 64 addresses would fit before the end of the /24. Its six host bits must all be zero at the network boundary. Clearing them in .160 gives .128, so that proposed allocation overlaps room B.

## Implementation

Save as `subnets.py` and run `python subnets.py`. This version computes the bounds directly and checks the result against Python's standard library for all 33 valid prefix lengths.

```python
from ipaddress import IPv4Address, IPv4Network

def bounds(address, prefix):
    if not 0 <= prefix <= 32:
        raise ValueError("invalid prefix")
    value = int(IPv4Address(address))
    host_bits = 32 - prefix
    wildcard = (1 << host_bits) - 1
    base = value & ~wildcard
    return IPv4Address(base), IPv4Address(base | wildcard)

address = "192.0.2.141"
for prefix in range(33):
    net = IPv4Network((address, prefix), strict=False)
    assert bounds(address, prefix) == (net.network_address, net.broadcast_address)
print(*bounds(address, 26))
rooms = [IPv4Network("192.0.2.0/25"),
         IPv4Network("192.0.2.128/26"),
         IPv4Network("192.0.2.192/27")]
for i, room in enumerate(rooms):
    assert all(not room.overlaps(other) for other in rooms[:i])
    print(room, room.num_addresses - 2)
```

```text
192.0.2.128 192.0.2.191
192.0.2.0/25 126
192.0.2.128/26 62
192.0.2.192/27 30
```

## How the bit arithmetic works

Shifting one left by six produces 64. Subtract one to get a bit mask of six trailing ones. AND with its complement clears those six positions. OR with the original mask sets them again to produce the last address. Python's integers are unbounded, but AND with a nonnegative 32-bit address restricts the result to its original width. Each bounds calculation uses constant work for IPv4. The pairwise overlap checks are quadratic in the number of rooms. For a large allocation table, sort networks by start address and scan for overlapping intervals.

## Interview questions

### Can two /26 networks always be summarized as one /25?

Only if they are adjacent and share the same first 25 bits. The blocks .64 and .128 are adjacent but straddle a /25 boundary. Advertising a wider aggregate would also cover addresses outside the intended range.

### Why does a /31 link work with two endpoints?

RFC 3021 specifies that both addresses can identify endpoints on a point-to-point link. There is no requirement to reserve a directed broadcast destination on that link. A /32 identifies one address. Applying the usual minus-two rule blindly produces nonsense in both cases.

### Which route wins when a /24 and a /26 match?

Among installed matching routes the longest prefix is more specific. A destination at .141 matches .128/26 and .0/24, so the /26 route controls forwarding.

## Revision

Convert the prefix to a count of host bits. Clear those bits to obtain the base and set them for the upper bound. Check alignment before allocating a block. Separate the size of the address set from the number of hosts permitted by the link type.
