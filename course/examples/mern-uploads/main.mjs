import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import multer from "multer";
import {randomUUID} from "node:crypto";
const app = express();
const objects = new Map(), metadata = new Map();
const parse = multer({
  storage:multer.memoryStorage(),
  limits:{files:1,fields:0,fileSize:1024,parts:2}
}).single("note");

app.post("/attachments",parse,(req,res) => {
  const file = req.file;
  if (!file || file.size === 0) return res.sendStatus(422);
  if (file.mimetype !== "text/plain") return res.sendStatus(415);
  let text;
  try { text = new TextDecoder("utf-8",{fatal:true}).decode(file.buffer); }
  catch { return res.sendStatus(422); }
  if (!text.trim() || text.includes("\0")) return res.sendStatus(422);
  const id = randomUUID();
  const key = "demo/" + id;
  objects.set(key,Buffer.from(file.buffer));
  metadata.set(id,{owner:"demo",key,size:file.size});
  res.status(201).json({id,size:file.size});
});
app.use((err,req,res,next) => {
  if (err instanceof multer.MulterError)
    return res.sendStatus(err.code === "LIMIT_FILE_SIZE" ? 413 : 400);
  next(err);
});
function send(data,type="text/plain") {
  return request(app).post("/attachments").attach("note",data,
    {filename:"notes.txt",contentType:type});
}
const ok = await send(Buffer.from("Grid")).expect(201);
const row = metadata.get(ok.body.id);
assert.equal(objects.get(row.key).toString(),"Grid");
await send(Buffer.alloc(0)).expect(422);
await send(Buffer.from([255])).expect(422);
await send(Buffer.from("Grid"),"application/octet-stream").expect(415);
await send(Buffer.alloc(1025,65)).expect(413);
assert.equal(objects.size,1);
console.log("objects",objects.size,"bytes",row.size);
