import {existsSync,readFileSync,writeFileSync} from "node:fs";
const file = "runs.txt";
const n = existsSync(file) ? Number(readFileSync(file,"utf8")) : 0;
if (!Number.isSafeInteger(n) || n < 0 || n >= Number.MAX_SAFE_INTEGER)
  throw new Error("invalid count");
writeFileSync(file,String(n+1));
console.log(n+1);
