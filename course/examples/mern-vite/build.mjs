import {build} from "vite";
import {readFileSync, readdirSync} from "node:fs";
import assert from "node:assert/strict";
process.env.VITE_PAGE_SIZE = "20";
process.env.SERVER_DEMO_MARKER = "server-only-fixture-731";
await build({mode:"training", configFile:false, envDir:false});
const assets = readdirSync("dist/assets").filter(s => s.endsWith(".js"));
assert.ok(assets.length > 0);
for (const name of assets) {
  const code = readFileSync("dist/assets/" + name, "utf8");
  assert.ok(!code.includes(process.env.SERVER_DEMO_MARKER));
}
