import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
import session from "express-session";
import {csrfSync} from "csrf-sync";
import {randomBytes} from "node:crypto";
app.use(session({secret:randomBytes(32).toString("hex"),name:"lab.sid",
  saveUninitialized:false,resave:false,cookie:{httpOnly:true,sameSite:"lax"}}));
const {generateToken,csrfSynchronisedProtection} = csrfSync();
app.get("/api/session",(req,res) => res.set("Cache-Control","no-store")
  .json({user:req.session.user ?? null,proof:generateToken(req)}));
app.use(csrfSynchronisedProtection);
app.post("/api/demo",(req,res,next) => {
  req.session.regenerate(err => {
    if (err) return next(err);
    req.session.user = "A";
    req.session.save(e => e ? next(e) : res.status(204).end());
  });
});
app.post("/api/logout",(req,res,next) => {
  req.session.destroy(err => {
    if (err) return next(err);
    res.clearCookie("lab.sid",{path:"/"});
    res.status(204).end();
  });
});
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
