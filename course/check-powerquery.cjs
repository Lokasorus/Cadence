// Validate lesson syntax only. Evaluating M requires a Power Query engine.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const {TaskUtils, DefaultSettings} = require("@microsoft/powerquery-parser");

async function check() {
  const text = fs.readFileSync(process.argv[2], "utf8");
  const result = await TaskUtils.tryLexParse(DefaultSettings, text);
  assert(TaskUtils.isParseStageOk(result), "Power Query syntax failed for " + process.argv[2]);
  const broken = await TaskUtils.tryLexParse(DefaultSettings, "let Broken = in");
  assert(TaskUtils.isError(broken));
}
check().catch(error => { console.error(error); process.exitCode = 1; });
