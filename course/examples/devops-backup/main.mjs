import assert from "node:assert/strict";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {mkdtemp,rm,stat} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient} from "mongodb";

const run = promisify(execFile);
const folder = await mkdtemp(join(tmpdir(),"planner-backup-"));
try {
  const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
  const uri = server.getUri();
  const client = new MongoClient(uri);
  try {
    await client.connect();
    const source = client.db("planner_source").collection("tasks");
    const restored = client.db("planner_restored").collection("tasks");
    await source.createIndex({owner:1,title:1},{name:"owner_title",unique:true});
    const rows = [
      {_id:1,owner:"A",title:"Grid",revision:1},
      {_id:2,owner:"B",title:"Grid",revision:1}
    ];
    await source.insertMany(rows);
    const path = join(folder,"tasks.archive");
    const archive = "--archive="+path;
    await run("mongodump",["--uri="+uri,"--db=planner_source",archive,"--gzip"],
              {timeout:20000});
    assert((await stat(path)).size > 0);
    await source.updateOne({_id:1},{$inc:{revision:1}});
    await run("mongorestore",["--uri="+uri,archive,"--gzip","--stopOnError",
      "--nsFrom=planner_source.tasks","--nsTo=planner_restored.tasks"],
      {timeout:20000});
    assert.deepEqual(await restored.find().sort({_id:1}).toArray(),rows);
    assert.equal((await source.findOne({_id:1})).revision,2);
    console.log("source revision 2, restored revision 1");
    const indexes = await restored.indexes();
    assert(indexes.some(x=>x.name==="owner_title" && x.unique));
    await assert.rejects(restored.insertOne({_id:3,owner:"A",title:"Grid"}),
                         e=>e.code===11000);
    assert.equal(await restored.countDocuments(),2);
    console.log("two owners preserved, duplicate rejected");
  } finally {
    try { await client.close(); } finally { await server.stop(); }
  }
} finally {
  await rm(folder,{recursive:true,force:true});
}
