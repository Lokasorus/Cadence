import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import session from "express-session";
import {csrfSync} from "csrf-sync";
import {randomBytes} from "node:crypto";

function makeApp(secure) {
  const app = express();
  if (secure) app.set("trust proxy","loopback");
  app.use(session({
    name:"study.sid",secret:randomBytes(32).toString("hex"),
    resave:false,saveUninitialized:false,
    cookie:{secure,httpOnly:true,sameSite:"lax",path:"/"}
  }));
  const {generateToken,csrfSynchronisedProtection} = csrfSync();
  let writes = 0;
  app.get("/bootstrap",(req,res) =>
    res.set("Cache-Control","no-store").json({token:generateToken(req)}));
  app.get("/count",(req,res) => res.json({writes}));
  app.post("/notes",csrfSynchronisedProtection,(req,res) =>
    res.json({writes:++writes}));
  app.use((err,req,res,next) => {
    if (err.status === 403) return res.sendStatus(403);
    next(err);
  });
  return app;
}
const browser = request.agent(makeApp(false));
const {body} = await browser.get("/bootstrap").expect(200);
await browser.post("/notes").expect(403);
await browser.get("/count").expect(200,{writes:0});
await browser.post("/notes").set("x-csrf-token",body.token)
  .expect(200,{writes:1});
const test = await request(makeApp(true)).get("/bootstrap")
  .set("X-Forwarded-Proto","https").expect(200);
const cookie = test.headers["set-cookie"][0];
for (const flag of ["HttpOnly","Secure","SameSite=Lax","Path=/"])
  assert.ok(cookie.split("; ").includes(flag));
console.log("missing header 403, valid submission 200, writes 1");
console.log("secure cookie configuration checked");
