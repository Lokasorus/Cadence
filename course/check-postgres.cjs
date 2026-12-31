// Execute a trusted lesson in a fresh in-memory PostgreSQL database.
const { PGlite } = require("@electric-sql/pglite");
const fs = require("node:fs");
async function main() {
  const db = new PGlite();
  try {
    const results = await db.exec(fs.readFileSync(0, "utf8"));
    for (const row of results.at(-1).rows) console.log(Object.values(row).join("|"));
  } finally {
    await db.close();
  }
}
main().catch(error => {console.error(error);process.exitCode = 1;});
