import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const rows = db.collection("tasks");
  const name = await rows.createIndex({owner:1,key:1},
    {unique:true,name:"unique_owner_title"});
  const indexes = await rows.listIndexes().toArray();
  const installed = indexes.find(i => i.name === name);
  assert.equal(installed.unique,true);
  assert.deepEqual(Object.keys(installed.key),["owner","key"]);

  function add(owner,title) {
    const clean = title.trim();
    if (!clean) throw Error("blank title");
    return rows.insertOne({owner,title:clean,key:clean.toLowerCase()});
  }
  const duplicate = e => e.code === 11000 &&
    e.keyPattern.owner === 1 && e.keyPattern.key === 1;
  await add("A","Grid");
  await assert.rejects(add("A"," GRID "),duplicate);
  const b = await add("B","Grid");
  await assert.rejects(rows.updateOne({_id:b.insertedId},{$set:{owner:"A"}}),
    duplicate);
  assert.throws(() => add("A","  "),/blank/);
  const saved = await rows.find({},{projection:{_id:0,owner:1,key:1}})
    .sort({owner:1}).toArray();
  assert.deepEqual(saved,[{owner:"A",key:"grid"},{owner:"B",key:"grid"}]);
  console.log(name, saved.map(row => row.owner).join(","));
  console.log("duplicate insert and update rejected");
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
