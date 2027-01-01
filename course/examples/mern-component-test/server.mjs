import express from "express";
const app = express();
app.use(express.json({limit:"16kb"}));
// Express serves the built component without an application API.
app.use(express.static("dist"));
const server = app.listen(0,"127.0.0.1", () =>
  console.log("http://127.0.0.1:" + server.address().port));
