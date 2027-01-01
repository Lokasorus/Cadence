import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const names = new Set();
  async function scenario(label, fail=false) {
    const name = "planner_case_" + new ObjectId().toHexString();
    names.add(name);
    const owned = client.db(name);
    try {
      const tasks = owned.collection("tasks");
      await tasks.createIndex({title:1},{unique:true});
      await tasks.insertOne({_id:1,title:"Grid",note:label});
      if (fail) throw new Error("planned interruption");
      await assert.rejects(
        tasks.insertOne({_id:2,title:"Grid",note:"duplicate"}),
        e => e.code === 11000
      );
      assert.equal(await tasks.countDocuments(),1);
      return (await tasks.findOne({_id:1})).note;
    } finally {
      await owned.dropDatabase();
    }
  }
  const results = await Promise.allSettled([scenario("A"),scenario("B")]);
  for (const [i,value] of ["A","B"].entries()) {
    assert.equal(results[i].status,"fulfilled");
    assert.equal(results[i].value,value);
  }
  console.log("independent notes A B");
  await assert.rejects(scenario("C",true),/planned interruption/);
  const remaining = await db.admin().listDatabases();
  assert.equal(names.size,3);
  assert(!remaining.databases.some(x => names.has(x.name)));
  console.log("three namespaces removed");
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
