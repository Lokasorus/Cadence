import { build } from "esbuild";
import fs from "node:fs";
const dir = "../app/src/main/assets/";
await build({
  entryPoints: ["sandbox.mjs"],
  outfile: dir + "practice-worker.js",
  bundle: true,
  platform: "browser",
  loader: { ".wasm": "binary" },
  minify: true,
  legalComments: "inline",
  external: ["fs", "path", "crypto", "module"],
});
const licenses = [
  "quickjs-emscripten-core",
  "@jitl/quickjs-singlefile-browser-release-sync",
  "sql.js",
].map(
  (k) => k + "\n" + fs.readFileSync("node_modules/" + k + "/LICENSE", "utf8"),
);
fs.writeFileSync(dir + "Practice-Licenses.txt", licenses.join("\n\n"));
