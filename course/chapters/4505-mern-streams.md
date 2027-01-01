{"id": "mern-streams", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "Buffers streams and backpressure", "level": "Advanced", "tags": ["Copy multibyte task titles to a slow destination", "Node.js backend"], "prerequisites": "Buffers, asynchronous callbacks and event emitters", "related": ["mern-node-loop", "mern-paths"], "sources": {"Buffer | Node.js v26.15.1 Documentation": "https://nodejs.org/api/buffer.html", "Stream | Node.js v26.15.1 Documentation": "https://nodejs.org/api/stream.html", "Backpressuring in Streams | Node.js Learn": "https://nodejs.org/en/learn/modules/backpressuring-in-streams", "String decoder | Node.js v26.15.1 Documentation": "https://nodejs.org/api/string_decoder.html"}, "date": "2027-01-01"}

## Copy multibyte task titles to a slow destination

A task export contains a euro sign. After a streaming conversion the title contains replacement characters. Another run exhausts memory because the producer queues data much faster than the destination writes it. These bugs share an incorrect assumption that a chunk is a complete, immediately consumed record.

A Buffer is a sequence of bytes. A text encoding specifies how bytes represent characters. A UTF-8 character can span chunk boundaries, so decoding each chunk independently can discard information. A StringDecoder retains an incomplete sequence between writes and completes it when more bytes arrive. A logical line can likewise span chunks even after decoding.

## Follow the pressure signal

A writable stream accepts data into a queue. The boolean result from write tells a cooperative producer whether it should keep writing. False means the current chunk was accepted but the producer should wait for drain before sending more. The high-water mark is a threshold for this advice. It is not a hard limit on total process memory. A readable stream connected through pipeline can use the built-in flow control and error propagation.

```dot
"UTF-8 buffer" -> "Chunk A" [label="partial sign"]
"UTF-8 buffer" -> "Chunk B" [label="remaining bytes"]
"Chunk A" -> "Decoder" [label="retain prefix"]
"Chunk B" -> "Decoder" [label="finish sign"]
"Decoder" -> "Slow sink" [label="decoded text"]
"Slow sink" -> "Pause writer" [label="false until drain"]
```

## Worked example

The text A€B occupies five bytes. The first chunk contains A and the first byte of the three-byte euro sign. The second contains the remaining two bytes and B. Independent decoding fails the equality check. The incremental decoder reconstructs the full title. A one-byte high-water mark and delayed write callbacks force pressure on both writes. The producer must send each chunk once.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import {Writable} from "node:stream";
import {finished} from "node:stream/promises";
import {StringDecoder} from "node:string_decoder";
import {once} from "node:events";

const input = "A€B";
const bytes = Buffer.from(input,"utf8");
const parts = [bytes.subarray(0,2),bytes.subarray(2)];
assert.equal(bytes.length,5);
assert.notEqual(parts.map(b => b.toString()).join(""), input);
const decoder = new StringDecoder("utf8");
const chunks = parts.map(b => decoder.write(b));
chunks.push(decoder.end());
assert.equal(chunks.join(""),input);

const received = [];
const sink = new Writable({
  highWaterMark:1,
  write(chunk, encoding, next) {
    setImmediate(() => { received.push(chunk); next(); });
  }
});
let pauses = 0;
for (const text of chunks) {
  if (!text) continue;
  if (!sink.write(text)) {
    pauses++;
    await once(sink,"drain");
  }
}
sink.end();
await finished(sink);
assert.equal(pauses,2);
assert.equal(Buffer.concat(received).toString(),input);
console.log(bytes.length, "bytes", pauses, "pauses");
console.log("round trip", Buffer.concat(received).toString() === input);
```

```text
5 bytes 2 pauses
round trip true
```

## Reading the result

The decoder produces A and then the completed sign followed by B. Its final flush is empty for this complete input. Rewriting the same chunk after drain would duplicate it. Ignoring the signal instead allows queued bytes to grow with a slow destination. Returning the write callback too early would falsely signal capacity.

The received array deliberately retains all bytes so this tiny test can compare them. A real streaming export should write to its destination without retaining prior chunks. Prefer pipeline for a full copy so a failed stream can trigger cleanup of the connected stages. Handle invalid or truncated input according to a documented decoding policy.

## Interview questions

### Why does text length differ from byte length?

JavaScript string length counts UTF-16 code units. UTF-8 uses a variable number of bytes. Use the encoded byte length when computing a body size.

### Can increasing the high-water mark fix slow storage?

A larger buffer can absorb a burst but cannot remove a sustained throughput gap. Measure queue size and write latency before spending more memory.

### What if the input is CSV with quoted newlines?

A decoder solves character boundaries only. A parser must track quote state across chunks and recognize record endings outside quoted fields. Add fixtures that split both a character and a quoted field.

## Revision

Preserve partial character sequences. Treat false as accepted with pressure, wait for drain and verify completion. Count bytes separately from records.
