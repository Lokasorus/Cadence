import { mkdirSync, cpSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { createHash } from "node:crypto";
for (const folder of ["server",".openai"]) mkdirSync("dist/"+folder,{recursive:true});
cpSync(".openai/hosting.json","dist/.openai/hosting.json");
cpSync("drizzle","dist/drizzle",{recursive:true});
const types = {
  vsix: "application/octet-stream",
  webp: "image/webp",
  woff2: "font/woff2",
  css: "text/css",
  js: "application/javascript",
  mjs: "application/javascript",
  html: "text/html; charset=utf-8",
  txt: "text/plain",
  webmanifest: "application/manifest+json",
  svg: "image/svg+xml",
};
const files = {},
  hash = createHash("sha256");
for (const name of readdirSync("public").sort()) {
  const type = types[name.split(".").at(-1)];
  if (!type || name.startsWith(".")) throw Error(name);
  const bytes = readFileSync("public/" + name);
  hash.update(bytes);
  files[name] = [type, gzipSync(bytes, { level: 9 }).toString("base64")];
}
const sw = readFileSync("worker/sw.js", "utf8")
  .replace("__VERSION__", hash.digest("hex").slice(0, 14))
  .replace(
    "__ASSETS__",
    JSON.stringify(Object.keys(files).map((n) => "/" + n)),
  );
files["sw.js"] = ["application/javascript", gzipSync(sw).toString("base64")];
writeFileSync(
  "dist/server/index.js",
  readFileSync("worker/index.js", "utf8").replace("__FILES__", () =>
    JSON.stringify(files),
  ) + "\n" + readFileSync("worker/service.js","utf8"),
);
