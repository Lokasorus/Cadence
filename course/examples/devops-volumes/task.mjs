import {readFileSync,writeFileSync,existsSync} from "node:fs";
const file = "/data/task.json";
if (process.argv[2] === "write")
  writeFileSync(file,JSON.stringify({title:"Grid",revision:1}),{flag:"wx"});
if (!existsSync(file)) console.log("empty");
else {
  const item = JSON.parse(readFileSync(file,"utf8"));
  console.log(item.title, "revision",item.revision);
}
