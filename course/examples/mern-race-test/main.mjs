import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const slots = db.collection("slots");
  async function trial(guarded) {
    await slots.replaceOne({_id:1},{_id:1,remaining:1,winners:[]},{upsert:true});
    const gate = Promise.withResolvers();
    let arrivals = 0;
    const timeout = setTimeout(() => gate.reject(Error("barrier timeout")),5000);
    gate.promise.catch(() => {});
    async function compete(who) {
      const observed = await slots.findOne({_id:1});
      assert.equal(observed.remaining,1);
      if (++arrivals === 2) gate.resolve();
      await gate.promise;
      const filter = guarded ? {_id:1,remaining:{$gt:0}} : {_id:1};
      const result = await slots.updateOne(filter,
        {$inc:{remaining:-1},$push:{winners:who}});
      return result.matchedCount;
    }
    try {
      const result = await Promise.all([compete("A"),compete("B")]);
      const row = await slots.findOne({_id:1});
      const successes = result[0] + result[1];
      assert.equal(row.winners.length,successes);
      if (guarded) assert.deepEqual(row.winners,[result[0] ? "A" : "B"]);
      return [successes,row.remaining];
    } finally { clearTimeout(timeout); }
  }
  const broken = await trial(false);
  assert.deepEqual(broken,[2,-1]);
  for (let i=0; i<5; i++) assert.deepEqual(await trial(true),[1,0]);
  console.log("control",broken.join(","));
  console.log("guarded five times", "1,0");
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
