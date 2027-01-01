import {readFileSync,writeFileSync} from "node:fs";
const [input,output] = process.argv.slice(2);
const timestamp = process.env.SOURCE_DATE_EPOCH ?? "";
if (!/^[0-9]{1,12}$/.test(timestamp)) throw new Error("missing source time");
const rows = JSON.parse(readFileSync(input,"utf8")).map(({id,title}) => {
  if (!Number.isSafeInteger(id) || typeof title !== "string")
    throw new Error("bad record");
  return {id,title};
}).sort((a,b)=>a.id-b.id);
if (new Set(rows.map(x=>x.id)).size !== rows.length) throw new Error("duplicate id");
const value = {schema:1,epoch:Number(timestamp),rows};
writeFileSync(output,JSON.stringify(value)+"\n","utf8");
