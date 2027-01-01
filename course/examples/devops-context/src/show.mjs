import {readFileSync} from "node:fs";
console.log(readFileSync("label.txt","utf8").trim());
