import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
const memberships = new Map([["Mira",new Map([
  ["blue","editor"],["green","reader"]
])]]);
const notes = new Map([
  ["7",{space:"blue",body:"Grid"}],
  ["8",{space:"green",body:"SQL"}],
  ["9",{space:"red",body:"Private"}]
]);

function application(subject) {
  const app = express();
  app.use(express.json());
  const path = "/spaces/:space/notes/:id";
  function allow(action) {
    return (req,res,next) => {
      if (!subject) return res.sendStatus(401);
      const {space,id} = req.params;
      const role = memberships.get(subject)?.get(space);
      const note = notes.get(id);
      if (!["reader","editor"].includes(role) || note?.space !== space)
        return res.sendStatus(404);
      if (action !== "read" && !(action === "edit" && role === "editor"))
        return res.sendStatus(403);
      res.locals.note = note;
      next();
    };
  }
  app.get(path,allow("read"),(req,res) => res.json({body:res.locals.note.body}));
  app.put(path,allow("edit"),(req,res) => {
    const body = req.body?.body;
    if (typeof body !== "string" || !body.trim()) return res.sendStatus(422);
    res.locals.note.body = body.trim();
    res.status(204).end();
  });
  return app;
}

const blue = "/spaces/blue/notes/7", green = "/spaces/green/notes/8";
await request(application(null)).get(blue).expect(401);
const mira = request(application("Mira"));
await mira.get(green).expect(200,{body:"SQL"});
await mira.put(green).send({body:"No"}).expect(403);
await mira.get("/spaces/red/notes/9").expect(404);
await mira.get("/spaces/blue/notes/8").expect(404);
await mira.put(blue).send({body:"Flex"}).expect(204);
assert.deepEqual([...notes.values()].map(n => n.body),["Flex","SQL","Private"]);
console.log("editor 204, reader 403, unrelated 404, anonymous 401");
