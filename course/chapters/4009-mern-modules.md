{"id": "mern-modules", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "Modules and dependency boundaries", "level": "Intermediate", "tags": ["Keep grading rules independent of the screen", "JavaScript fundamentals"], "prerequisites": "Functions and closures", "related": ["mern-closures", "mern-callbacks"], "sources": {"Modules: ECMAScript modules | Node.js v26.15.1 Documentation": "https://nodejs.org/api/esm.html", "JavaScript modules - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules"}, "date": "2027-01-01"}

## Keep grading rules independent of the screen

A course shows a score on a dashboard and in a printable report. Copying the pass condition into both views works until a teacher changes the threshold and only one view gets updated. A module gives the policy a name, a private scope and a small public interface. Both consumers should depend on the same policy. Putting a DOM lookup inside that policy would break a command-line report even if the calculation itself were correct.

## From a specifier to a value

In an ECMAScript module a specifier identifies another module. Node resolves a relative specifier against its importing module's URL. Include the extension for local files. The loader links requested names to exports and evaluates dependencies. Static imports expose the dependency graph up front. Dynamic `import()` accepts a computed specifier and returns a promise for a namespace object. A missing dependency rejects that promise.

An export can expose a live binding. When the module reassigns an exported variable, consumers reading that binding see its new value. Destructuring a number from a namespace into a local constant instead captures a snapshot. The arrows below lead to one evaluated module in this process. Its internal count is deliberately observable so we can measure sharing.

```dot
"Dashboard" -> "policy.mjs" [label="import URL"]
"Print report" -> "policy.mjs" [label="same URL"]
"policy.mjs" -> "Private threshold" [label="read 70"]
"policy.mjs" -> "Exported checks" [label="increment"]
```

## Worked example

The script writes one temporary policy so both import calls can run from a single copied file. Initially checks is zero. The first score of 69 increments checks to one and fails. The boundary score of 70 increments it again and passes. A saved copy of zero stays zero. Finally the script imports a misspelled filename and verifies the diagnostic. Correcting the specifier to the existing URL is enough to recover.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";
import {mkdtemp, writeFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {pathToFileURL} from "node:url";

const root = await mkdtemp(join(tmpdir(), "marks-"));
try {
  const file = join(root, "policy.mjs");
  await writeFile(file, [
    "const threshold = 70;",
    "export let checks = 0;",
    "export function passes(score) {",
    "  checks += 1;",
    "  return score >= threshold;",
    "}"
  ].join("\n"));
  const url = pathToFileURL(file).href;
  const screen = await import(url);
  const print = await import(url);
  const {checks} = screen;
  assert.equal(screen, print);
  assert.equal("threshold" in screen, false);
  assert.equal(screen.passes(69), false);
  assert.equal(print.passes(70), true);
  assert.equal(screen.checks, 2);
  await assert.rejects(import(url + "x"), {code:"ERR_MODULE_NOT_FOUND"});
  console.log("snapshot", checks, "live", print.checks);
} finally {
  await rm(root, {recursive:true});
}
```

```text
snapshot 0 live 2
```

## Reading the result

The final line compares the destructured primitive with a fresh property read. File-to-URL conversion handles spaces and Windows drive letters. The temporary directory is removed even on assertion failure. For ordinary project files use a static named import and keep the source in version control.

Sharing a module saves repeated initialization but can contaminate tests. Here the counter is intentionally process-local and scores are assumed valid. For separate classrooms, export a factory creating a private counter per invocation. For an authoritative total across processes, persist events outside the module.

## Interview questions

### Can a consumer read threshold by importing everything?

A namespace includes exported names only. If the UI needs to explain the cutoff, export a policy description deliberately and test its consistency with the decision.

### Why might initialization run twice?

Node can resolve different URL queries to distinct module records. Compare the resolved URLs and execution contexts. Separate workers also need independent initialization even with identical paths.

### How would you break a cycle between policy and dashboard?

Move score calculation into a dependency-free module. Have the dashboard call it and format the result. If the policy needs a reporting side effect, accept a callback at the application boundary to keep the dependency direction clear.

## Revision

Own rules in one module. Export a narrow interface. Distinguish live reads from copied primitives and decide how long shared state should live.
