import assert from "node:assert/strict";
import {MongoMemoryServer} from "mongodb-memory-server-core";
import mongoose from "mongoose";

const server = await MongoMemoryServer.create({binary:{version:"8.3.16"}});
try {
  await mongoose.connect(server.getUri(),{dbName:"planner"});
  const schema = new mongoose.Schema({
    title:{type:String,required:true,trim:true,maxlength:60},
    lookup:{type:String,required:true}
  });
  schema.pre("validate",function() {
    if (typeof this.title === "string")
      this.lookup = this.title.toLowerCase();
  });
  const Note = mongoose.model("Note",schema);
  const original = await Note.create({title:" Grid "});
  assert.equal(original.title,"Grid");
  assert.equal(original.lookup,"grid");
  await assert.rejects(Note.create({title:" "}), e => e.name === "ValidationError");

  await Note.updateOne({_id:original._id},{$set:{title:"Flex"}},
    {runValidators:true});
  const changed = await Note.findById(original._id);
  assert.equal(changed.lookup,"grid");
  console.log("query",changed.title,changed.lookup);
  await changed.save();
  const repaired = await Note.findById(original._id).lean();
  assert.equal(repaired.lookup,"flex");
  assert.equal(await Note.countDocuments(),1);
  console.log("saved",repaired.title,repaired.lookup);
} finally {
  try { await mongoose.disconnect(); } finally { await server.stop(); }
}
