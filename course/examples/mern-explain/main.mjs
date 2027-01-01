import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const tasks = db.collection("tasks");
  await tasks.insertMany(Array.from({length:1000},(_,id) => ({
    _id:id,owner:id % 10,done:id % 2 !== 0,day:id,title:"Task " + id
  })));
  const index = await tasks.createIndex({owner:1,done:1,day:1,_id:1});
  function query(owner,hint) {
    return tasks.find({owner,done:false},{projection:{title:1}})
      .sort({day:1,_id:1}).limit(5).hint(hint);
  }
  const scan = { $natural:1 };
  const expected = [2,12,22,32,42];
  for (const hint of [scan,index]) {
    const page = await query(2,hint).toArray();
    assert.deepEqual(page.map(t => t._id),expected);
    const {executionStats:s} = await query(2,hint).explain("executionStats");
    assert.equal(s.nReturned,5);
    if (hint === index) {
      assert.ok(s.totalKeysExamined >= 5);
      assert.ok(s.totalDocsExamined <= 10);
    } else assert.equal(s.totalDocsExamined,1000);
    console.log(hint === index ? "index" : "scan",s.nReturned,s.totalDocsExamined);
  }
  assert.deepEqual(await query(3,index).toArray(),[]);
  await assert.rejects(query(2,"missing_index").toArray());
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
