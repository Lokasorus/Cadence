import assert from "node:assert/strict";
import {Readable} from "node:stream";
import {pipeline} from "node:stream/promises";
import {parse} from "csv-parse";

function* chunks(text) {
  const bytes = Buffer.from(text);
  for (let i = 0; i < bytes.length; i += 5)
    yield bytes.subarray(i, i + 5);
}
async function stage(source) {
  const rows = new Map();
  let header = false;
  const parser = parse({bom:true, max_record_size:4096});
  await pipeline(source, parser, async records => {
    for await (const record of records) {
      if (!header) {
        if (JSON.stringify(record) !== '["id","title","minutes"]')
          throw Error("invalid header");
        header = true;
        continue;
      }
      const [id,title,raw] = record.map(s => s.trim());
      if (!id || !title || !/^\d+$/.test(raw) ||
          Number(raw) < 1 || Number(raw) > 180)
        throw Error("invalid row");
      if (rows.has(id)) throw Error("duplicate " + id);
      rows.set(id,{id,title,minutes:Number(raw)});
    }
  });
  if (!header) throw Error("missing header");
  return rows;
}
const read = text => stage(Readable.from(chunks(text)));
const head = "id,title,minutes\n";
let live = await read(head + 'A,"Read, revise",20\nB,"Line\nbreak",15\n');
const previous = live;
assert.equal(live.get("B").title, "Line\nbreak");
console.log(live.size, [...live.values()].reduce((n,t) => n + t.minutes, 0));
for (const [text, reason] of [
  [head + "A,One,1\nA,Two,2", /duplicate A/],
  [head + 'C,"open,3', /quote/i],
  ["title,id,minutes\n", /invalid header/],
  [head + "A,One,181", /invalid row/],
  ["", /missing header/]
]) {
  await assert.rejects(async () => { live = await read(text); }, reason);
  assert.equal(live,previous);
}
console.log("retained", [...live.keys()].join(","));
console.log("header only", (await read(head)).size);
