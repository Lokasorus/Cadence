import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import session from "express-session";
import argon2 from "argon2";
import {randomBytes} from "node:crypto";

const password = randomBytes(24).toString("hex");
const verifier = await argon2.hash(password);
const app = express();
app.use(express.json({limit:"4kb"}));
app.use(session({
  name:"study.sid",secret:randomBytes(32).toString("hex"),
  resave:false,saveUninitialized:false,
  cookie:{httpOnly:true,sameSite:"lax",maxAge:600000}
}));
function change(req,operation) {
  return new Promise((resolve,reject) =>
    req.session[operation](e => e ? reject(e) : resolve()));
}
app.post("/login",async (req,res) => {
  const {name,password:input} = req.body ?? {};
  if (typeof input !== "string") return res.sendStatus(400);
  const valid = await argon2.verify(verifier,input);
  if (!valid || name !== "A") return res.sendStatus(401);
  await change(req,"regenerate");
  req.session.learner = "A";
  await change(req,"save");
  res.status(204).end();
});
app.get("/me",(req,res) => {
  if (!req.session.learner) return res.sendStatus(401);
  res.json({id:req.session.learner});
});
app.post("/logout",async (req,res) => {
  await change(req,"destroy");
  res.clearCookie("study.sid",{path:"/"});
  res.status(204).end();
});

const browser = request.agent(app);
await browser.get("/me").expect(401);
await browser.post("/login").send({}).expect(400);
await browser.post("/login").send({name:"A",password}).expect(204);
await browser.get("/me").expect(200,{id:"A"});
await request(app).get("/me").expect(401);
await browser.post("/logout").expect(204);
await browser.get("/me").expect(401);
console.log("profile before 401, signed in 200, separate client 401, after 401");
