import assert from "node:assert/strict";
import express from "express";
import request from "supertest";
import argon2 from "argon2";
import {randomBytes} from "node:crypto";

const app = express();
app.use(express.json({limit:"4kb"}));
const users = new Map();
const options = {
  type:argon2.argon2id,memoryCost:19456,timeCost:2,parallelism:1
};
app.post("/register",async (req,res) => {
  const {name,password} = req.body ?? {};
  if (typeof name !== "string" || !/^[A-Za-z]{3,20}$/.test(name) ||
      typeof password !== "string" || password.length < 15 ||
      password.length > 128) return res.sendStatus(422);
  const key = name.toLowerCase();
  const verifier = await argon2.hash(password,options);
  if (!users.has(key)) users.set(key,{name:key,verifier});
  res.status(202).json({name:key});
});

const password = randomBytes(24).toString("hex");
const api = request(app);
for (const name of ["Mira","MIRA"])
  await api.post("/register").send({name,password}).expect(202,{name:"mira"});
await api.post("/register").send({name:"X"}).expect(422);
const saved = users.get("mira");
assert.equal(users.size,1);
assert.ok(!("password" in saved));
assert.equal(await argon2.verify(saved.verifier,password),true);
assert.notEqual(await argon2.hash(password,options),saved.verifier);
console.log("records",users.size,"verified",true);
console.log("stored fields",Object.keys(saved).sort().join(","));
