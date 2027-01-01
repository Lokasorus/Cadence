import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
import {MongoMemoryServer} from "mongodb-memory-server-core";
import {MongoClient,ObjectId} from "mongodb";
import {randomBytes} from "node:crypto";
import session from "express-session";
import {csrfSync} from "csrf-sync";
import argon2 from "argon2";
import {z} from "zod";

const container = process.env.PLANNER_CONTAINER === "1";
const mongo = container ? null :
  await MongoMemoryServer.create({binary:{version:"8.3.16"}});
const client = new MongoClient(container ?
  "mongodb://db:27017" : mongo.getUri(),{serverSelectionTimeoutMS:3000});
await client.connect();
const db = client.db("planner_lab");
const tasks = db.collection("tasks");
await tasks.createIndex({owner:1,key:1,_id:1});
await tasks.createIndex({owner:1,_id:-1});

const accounts = new Map();
for (const name of ["Mira","Leon"])
  accounts.set(name,await argon2.hash("local-study-demo",{type:argon2.argon2id}));
app.get("/live",(req,res) => res.json({live:true}));
app.get("/ready",async (req,res) => {
  try { await db.command({ping:1}); res.json({ready:true}); }
  catch { res.status(503).json({ready:false}); }
});
app.use(session({name:"planner.sid",resave:false,saveUninitialized:false,
  secret:randomBytes(32).toString("hex"),
  cookie:{httpOnly:true,sameSite:"lax",maxAge:1800000}}));
const {generateToken,csrfSynchronisedProtection} = csrfSync();
function call(req,fn) {
  return new Promise((resolve,reject) =>
    req.session[fn](err => err ? reject(err) : resolve()));
}
app.use("/api",(req,res,next) => { res.set("Cache-Control","no-store"); next(); });
app.get("/api/session",(req,res) =>
  res.json({name:req.session.user ?? null,proof:generateToken(req)}));
app.use("/api",csrfSynchronisedProtection);
app.post("/api/login",async (req,res) => {
  const {name,password} = req.body ?? {};
  const hash = accounts.get(name);
  if (!hash || typeof password !== "string" || !await argon2.verify(hash,password))
    return res.status(401).json({error:"Sign-in failed"});
  await call(req,"regenerate");
  req.session.user = name;
  await call(req,"save");
  res.json({ok:true});
});
app.post("/api/logout",async (req,res) => {
  await call(req,"destroy");
  res.clearCookie("planner.sid",{path:"/"});
  res.json({ok:true});
});

function repository(owner) {
  const project = row => ({
    id:row._id.toHexString(),title:row.title,note:row.note,revision:row.revision
  });
  return {
    async list({q,order,page}) {
      const where = {owner};
      if (q) where.key = {$regex:RegExp.escape(q.toLowerCase())};
      const sort = order === "title" ? {key:1,_id:1} : {_id:-1};
      const rows = await tasks.find(where).sort(sort).skip(2*(page-1)).limit(3).toArray();
      return {rows:rows.slice(0,2).map(project),more:rows.length > 2};
    },
    async get(_id) {
      const row = await tasks.findOne({_id,owner});
      return row ? project(row) : null;
    },
    async create(fields) {
      const row = {_id:new ObjectId(),owner,revision:1,...fields};
      await tasks.insertOne(row);
      return project(row);
    },
    async edit(_id,revision,fields) {
      const row = await tasks.findOneAndUpdate({_id,owner,revision},
        {$set:fields,$inc:{revision:1}},{returnDocument:"after"});
      return row ? project(row) : null;
    }
  };
}
app.use("/api/tasks",(req,res,next) => {
  if (!req.session.user) return res.status(401).json({error:"Sign in again"});
  res.locals.repo = repository(req.session.user);
  next();
});
const draft = z.strictObject({title:z.string().trim().min(1).max(60),
  note:z.string().max(500)});
const update = draft.extend({revision:z.number().int().positive()});
const query = z.strictObject({
  q:z.string().trim().max(60).default(""),
  order:z.enum(["title","new"]).default("title"),
  page:z.string().regex(/^[1-9]\d{0,4}$/).default("1").transform(Number)
});
const fields = ({title,note}) => ({title,note,key:title.toLowerCase()});
function validate(schema) {
  return (req,res,next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) return res.status(422).json({error:"Check title and note"});
    res.locals.input = result.data;
    next();
  };
}
function identify(req,res,next) {
  if (!/^[a-f0-9]{24}$/i.test(req.params.id))
    return res.status(400).json({error:"Invalid task ID"});
  res.locals.id = new ObjectId(req.params.id);
  next();
}
app.get("/api/tasks",async (req,res) => {
  const filters = query.safeParse(req.query);
  if (!filters.success) return res.status(400).json({error:"Invalid filters"});
  res.json(await res.locals.repo.list(filters.data));
});
app.get("/api/tasks/:id",identify,async (req,res) => {
  const row = await res.locals.repo.get(res.locals.id);
  if (!row) return res.status(404).json({error:"Unavailable"});
  res.json(row);
});
app.post("/api/tasks",validate(draft),async (req,res) => {
  const row = await res.locals.repo.create(fields(res.locals.input));
  res.location("/api/tasks/" + row.id).status(201).json(row);
});
app.put("/api/tasks/:id",identify,validate(update),async (req,res) => {
  const {repo,id,input} = res.locals;
  const changed = await repo.edit(id,input.revision,fields(input));
  if (changed) return res.json(changed);
  if (await repo.get(id))
    return res.status(409).json({error:"Changed elsewhere. Refresh to compare."});
  res.status(404).json({error:"Unavailable"});
});
app.use((err,req,res,next) => {
  if (res.headersSent) return next(err);
  const status = [400,403,413].includes(err.status) ? err.status : 500;
  res.status(status).json({error:"Request failed. Check session and retry."});
});
app.use(express.static("dist"));
const server = app.listen(container ? 8080 : 0,container ? "0.0.0.0" : "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
async function stop() {
  server.close();
  server.closeAllConnections();
  await client.close();
  if (mongo) await mongo.stop();
}
process.once("SIGINT",stop);
process.once("SIGTERM",stop);
if (!container) { process.stdin.once("end",stop); process.stdin.resume(); }
