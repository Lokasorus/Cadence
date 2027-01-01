import {readFileSync,writeFileSync} from "node:fs";
const titles = readFileSync("titles.txt","utf8").split(/\r?\n/);
const rows = titles.map(x => x.trim()).filter(Boolean);
writeFileSync("index.json",JSON.stringify([...new Set(rows)].sort()));
