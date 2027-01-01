import assert from "node:assert/strict";
import {MongoDBContainer} from "@testcontainers/mongodb";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient} from "mongodb";

const mode = process.argv[2] ?? "process";
if (!["container","process"].includes(mode)) throw new Error("unknown mode");
const spec = new MongoDBContainer("mongo:8.0.40");
const instance = mode === "container" ? await spec.start() :
  await MongoMemoryServer.create({binary:{version:"8.3.16"}});
try {
  const uri = mode === "container" ? instance.getConnectionString() : instance.getUri();
  const client = new MongoClient(uri,{directConnection:true,
                                      serverSelectionTimeoutMS:10000});
  try {
    await client.connect();
    const db = client.db("planner_contract");
    assert.equal((await db.command({ping:1})).ok,1);
    const tasks = db.collection("tasks");
    await tasks.createIndex({owner:1,title:1},{unique:true});
    const add = owner => tasks.insertOne({owner,title:"Grid"});
    await add("A");
    await assert.rejects(add("A"),e => e.code === 11000);
    await add("B");
    const count = await tasks.countDocuments();
    assert.equal(count,2);
    console.log(mode,count,"rows, duplicate rejected");
  } finally {
    await client.close();
  }
} finally {
  await instance.stop();
}
