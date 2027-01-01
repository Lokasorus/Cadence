import {accessSync,constants,writeFileSync,readFileSync} from "node:fs";
import {join} from "node:path";
const dir = process.argv[2];
if (dir === "/reports") {
  if (process.getuid() === 0) throw new Error("unexpected root");
  console.log("uid",process.getuid());
  try {
    accessSync("/app",constants.W_OK);
    throw new Error("application writable");
  } catch (e) {
    if (!["EACCES","EROFS"].includes(e.code)) throw e;
  }
}
const file = join(dir,"count.json");
writeFileSync(file,JSON.stringify({completed:2}),{mode:0o600});
console.log(JSON.parse(readFileSync(file,"utf8")).completed);
