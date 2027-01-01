import variant from "@jitl/quickjs-singlefile-browser-release-sync";
import { newQuickJSWASMModuleFromVariant } from "quickjs-emscripten-core";
import initSqlJs from "sql.js";
import wasm from "./node_modules/sql.js/dist/sql-wasm-browser.wasm";

// Only the isolated interpreter sees a submission. No host handles are passed to the guest.
async function javascript(source, cases) {
  const js = await newQuickJSWASMModuleFromVariant(variant);
  return cases.map((input) => {
    const vm = js.newContext();
    vm.runtime.setMemoryLimit(16 * 1024 * 1024);
    vm.runtime.setMaxStackSize(384 * 1024);
    const deadline = Date.now() + 400;
    vm.runtime.setInterruptHandler(() => Date.now() > deadline);
    try {
      const r = vm.evalCode(
        '"use strict";\n' +
          source +
          "\n; JSON.stringify(solve(..." +
          JSON.stringify(input) +
          "))",
      );
      const val = r.error || r.value;
      try {
        if (r.error)
          throw Error(
            String(vm.dump(val)?.message || "Execution failed").slice(0, 250),
          );
        const raw = vm.getString(val);
        if (!raw || raw.length > 16000)
          throw Error("Expected a JSON result under 16 KB");
        return JSON.parse(raw);
      } finally {
        val.dispose();
      }
    } finally {
      vm.dispose();
    }
  });
}
async function sql(text, fixtures) {
  const SQL = await initSqlJs({ wasmBinary: wasm });
  if (
    !/^\s*(SELECT|WITH)\b/i.test(text) ||
    text.trim().replace(/;$/, "").includes(";")
  )
    throw Error("Use one SELECT or WITH query.");
  return fixtures.map((setup) => {
    const db = new SQL.Database();
    try {
      db.run(setup);
      db.run("PRAGMA query_only = ON");
      const q = db.prepare(text),
        rows = [];
      try {
        while (q.step()) {
          const row = q.get();
          if (rows.length === 100 || JSON.stringify(row).length > 8000)
            throw Error("Limit results to 100 short rows.");
          rows.push(row);
        }
      } finally {
        q.free();
      }
      return rows;
    } finally {
      db.close();
    }
  });
}
self.onmessage = async ({ data }) => {
  try {
    if (
      typeof data.code !== "string" ||
      data.code.length > 24000 ||
      data.inputs.length > 20
    )
      throw Error("Check the size of this run.");
    const result = await (data.lang === "SQL" ? sql : javascript)(
      data.code,
      data.inputs,
    );
    self.postMessage({ result });
  } catch (e) {
    self.postMessage({ error: String(e?.message || e).slice(0, 280) });
  }
};
