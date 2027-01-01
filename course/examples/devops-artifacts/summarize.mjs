import {writeFileSync} from "node:fs";
const revision = process.env.GITHUB_SHA;
if (!revision) throw new Error("revision required");
const rows = [{done:true},{done:false}];
const done = rows.filter(row => row.done).length;
writeFileSync("summary.json",JSON.stringify({revision,done,total:rows.length}));
