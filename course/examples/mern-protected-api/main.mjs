import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import {randomBytes} from "node:crypto";
import argon2 from "argon2";
import session from "express-session";
import {csrfSync} from "csrf-sync";

const secret = () => randomBytes(32).toString("hex");
const fixtures = {A:secret(),B:secret()};
const accounts = new Map();
for (const [id,pw] of Object.entries(fixtures))
  accounts.set(id,await argon2.hash(pw,{type:argon2.argon2id}));
const notes = new Map([
  ["1",{owner:"A",body:"Grid"}],["2",{owner:"B",body:"SQL"}]
]);
const app = express();
app.use(express.json({limit:"4kb"}));
app.use(session({secret:secret(),name:"lab.sid",resave:false,
  saveUninitialized:false,cookie:{httpOnly:true,sameSite:"lax",maxAge:600000}}));
const {generateToken,csrfSynchronisedProtection} = csrfSync();
app.get("/bootstrap",(req,res) =>
  res.set("Cache-Control","no-store").json({token:generateToken(req)}));
app.use(csrfSynchronisedProtection);
function change(req,op) {
  return new Promise((resolve,reject) =>
    req.session[op](err => err ? reject(err) : resolve()));
}
app.post("/login",async (req,res) => {
  const {id,password} = req.body ?? {};
  if (typeof password !== "string") return res.sendStatus(400);
  const saved = accounts.get(id);
  const verified = await argon2.verify(saved ?? accounts.get("A"),password);
  if (!saved || !verified) return res.sendStatus(401);
  await change(req,"regenerate");
  req.session.user = id;
  await change(req,"save");
  res.status(204).end();
});
app.use((req,res,next) => {
  if (!req.session.user) return res.sendStatus(401);
  next();
});
app.post("/logout",async (req,res) => {
  await change(req,"destroy");
  res.clearCookie("lab.sid",{path:"/"});
  res.status(204).end();
});
app.use("/notes/:id",(req,res,next) => {
  const row = notes.get(req.params.id);
  if (row?.owner !== req.session.user) return res.sendStatus(404);
  res.locals.row = row;
  res.set("Cache-Control","no-store");
  next();
});
app.get("/notes/:id",(req,res) => res.json({body:res.locals.row.body}));
app.put("/notes/:id",(req,res) => {
  const body = req.body?.body;
  if (typeof body !== "string" || !body.trim()) return res.sendStatus(422);
  res.locals.row.body = body.trim();
  res.status(204).end();
});
app.use((err,req,res,next) => {
  res.sendStatus(err.status === 403 ? 403 : 500);
});

async function signedIn(id) {
  const browser = request.agent(app);
  const token = async () => (await browser.get("/bootstrap").expect(200)).body.token;
  const guestProof = await token();
  await browser.post("/login").set("x-csrf-token",guestProof)
    .send({id,password:fixtures[id]}).expect(204);
  return {browser,proof:await token()};
}
const a = await signedIn("A"), b = await signedIn("B");
await a.browser.get("/notes/1").expect(200,{body:"Grid"});
await b.browser.get("/notes/2").expect(200,{body:"SQL"});
await a.browser.get("/notes/2").expect(404);
await b.browser.get("/notes/1").expect(404);
const edit = id => b.browser.put("/notes/" + id)
  .set("x-csrf-token",b.proof).send({body:"Joins"});
await edit(1).expect(404);
await b.browser.put("/notes/2").send({body:"Other"}).expect(403);
await edit(2).expect(204);
assert.equal(notes.get("1").body,"Grid");
await a.browser.post("/logout").set("x-csrf-token",a.proof).expect(204);
await a.browser.get("/notes/1").expect(401);
await b.browser.get("/notes/2").expect(200,{body:"Joins"});
console.log("private reads isolated, unrelated edit denied");
console.log("signed-out A 401, active B 200");
