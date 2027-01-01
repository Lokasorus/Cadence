import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient, ObjectId} from "mongodb";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(server.getUri());
try {
  await client.connect();
  const db = client.db("planner");
  const notes = db.collection("notes");
  await notes.createIndex({owner:1,words:1,_id:1});

  function content(body) {
    if (typeof body !== "string" || !body.trim() || body.length > 500)
      throw Error("invalid note");
    const words = [...new Set(body.toLowerCase().match(/[a-z0-9]+/g) ?? [])];
    return {body:body.trim(),words};
  }
  function repository(owner) {
    if (typeof owner !== "string" || !owner) throw Error("missing owner");
    return {
      add(id,body) {
        if (!Number.isSafeInteger(id) || id < 1) throw Error("bad id");
        return notes.insertOne({_id:id,owner,revision:1,...content(body)});
      },
      async search(term,after=0) {
        if (typeof term !== "string" || !/^[a-z0-9]+$/i.test(term) ||
            !Number.isSafeInteger(after) || after < 0) throw Error("bad search");
        const found = await notes.find({
          owner,words:term.toLowerCase(),_id:{$gt:after}
        },{projection:{body:1,revision:1}}).sort({_id:1}).limit(2).toArray();
        return {rows:found.slice(0,1),next:found.length > 1 ? found[0]._id : null};
      },
      async edit(id,revision,body) {
        if (![id,revision].every(n => Number.isSafeInteger(n) && n > 0))
          throw Error("bad version or id");
        const result = await notes.updateOne({_id:id,owner,revision},
          {$set:content(body),$inc:{revision:1}});
        return result.matchedCount === 1;
      }
    };
  }

  const a = repository("A"), b = repository("B");
  await a.add(1,"Grid basics");
  await b.add(2,"Grid private");
  await a.add(3,"Grid notes");
  await a.add(4,"Gridlines");
  const first = await a.search("GRID");
  const second = await a.search("grid",first.next);
  assert.equal(first.next,1);
  assert.equal(second.next,null);
  assert.deepEqual([first.rows[0]._id,second.rows[0]._id],[1,3]);
  assert.ok(!("words" in first.rows[0]));
  assert.equal(await a.edit(2,1,"Other"),false);
  assert.equal(await a.edit(1,1,"Flex basics"),true);
  assert.equal(await a.edit(1,1,"Obsolete"),false);
  assert.equal((await a.search("grid")).rows[0]._id,3);
  assert.equal((await b.search("grid")).rows[0].body,"Grid private");
  assert.equal((await a.search("flex")).rows[0].revision,2);
  await assert.rejects(a.search("two words"),/bad search/);
  console.log("pages",first.rows[0]._id,second.rows[0]._id);
  const {_id, revision, body} = (await a.search("flex")).rows[0];
  console.log("updated",JSON.stringify({_id,revision,body}));
} finally {
  try { await client.close(); } finally { await server.stop(); }
}
