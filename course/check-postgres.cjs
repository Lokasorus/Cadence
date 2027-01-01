// Execute a trusted lesson in a fresh in-memory PostgreSQL database.
const { PGlite } = require("@electric-sql/pglite");
const fs = require("node:fs");
async function main() {
  const sql = fs.readFileSync(0, "utf8");
  const extensions = {};
  if (/^-- PostgreSQL with pgvector\b/.test(sql)) {
    extensions.vector = require("@electric-sql/pglite-pgvector").vector;
  }
  const db = new PGlite({ extensions });
  try {
    const results = await db.exec(sql);
    for (const row of results.at(-1).rows) console.log(Object.values(row).join("|"));
  } finally {
    await db.close();
  }
}
main().catch(error => {console.error(error);process.exitCode = 1;});
