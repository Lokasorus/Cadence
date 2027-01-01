import {readFileSync} from "node:fs";
const index = JSON.parse(readFileSync("index.json","utf8"));
if (!Array.isArray(index) || index.some(x => typeof x !== "string" || !x))
  throw new Error("invalid index");
console.log(JSON.stringify(index));
