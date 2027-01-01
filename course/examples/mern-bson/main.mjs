import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const tasks = db.collection("tasks");
  const raw = "650000000000000000000007";
  function id(value) {
    if (typeof value !== "string" || !/^[a-f0-9]{24}$/i.test(value))
      throw TypeError("invalid identifier");
    return new ObjectId(value);
  }
  await tasks.insertOne({
    _id:id(raw),title:"Grid",due:new Date("2027-01-05T09:00:00Z")
  });
  assert.equal(await tasks.findOne({_id:raw}),null);
  const row = await tasks.findOne({_id:id(raw)});
  assert.ok(row._id.equals(id(raw)));
  assert.ok(row.due instanceof Date);
  assert.equal(row.title,"Grid");
  const dto = {id:row._id.toHexString(),title:row.title,due:row.due.toISOString()};
  console.log(JSON.stringify(dto));
  assert.equal(await tasks.findOne({_id:id("650000000000000000000008")}),null);
  assert.throws(() => id("bad"),TypeError);
  await assert.rejects(tasks.insertOne({_id:id(raw)}), e => e.code === 11000);
  console.log("duplicate rejected");
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
