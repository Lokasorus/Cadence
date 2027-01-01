{"id": "mern-startup", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "Configuration and startup checks", "level": "Intermediate", "tags": ["Reject a broken deployment before listening", "Node.js backend"], "prerequisites": "Node environment variables and numeric conversion", "related": ["mern-values", "mern-http-server"], "sources": {"Environment Variables | Node.js v26.15.1 Documentation": "https://nodejs.org/api/environment_variables.html", "Process | Node.js v26.15.1 Documentation": "https://nodejs.org/api/process.html", "Errors | Node.js v26.15.1 Documentation": "https://nodejs.org/api/errors.html"}, "date": "2027-01-01"}

## Reject a broken deployment before listening

An operator disables planner imports by setting IMPORTS to false. The process starts and still accepts imports because a nonempty string is truthy. Another deployment supplies the port as 3000ms. Prefix parsing accepts the first four digits, hiding a configuration typo until a later incident.

Environment variables arrive as strings or are absent. The process needs typed settings with explicit defaults. Parse them once during startup before creating a socket, starting workers or scheduling jobs. Pass the resulting object to the code that depends on it. A function accepting an ordinary object is also easier to test than code that mutates process.env for each example.

## Decide which values may default

This planner defaults to port 3000 and keeps imports disabled when no flag is supplied. A workspace name is required to label local reports. Port zero is reserved for tests and rejected in this deployment policy. Accept only the exact text true or false for the switch. Distinguish an absent value from an empty one because an explicitly blank setting may indicate a deployment error.

```dot
"Environment" -> "Parse once" [label="text values"]
"Parse once" -> "Defaults" [label="absent optional keys"]
"Parse once" -> "Stop" [label="invalid supplied value"]
"Defaults" -> "Frozen settings" [label="typed fields"]
"Frozen settings" -> "Start service" [label="only after checks"]
```

## Worked example

Start with a workspace named demo, port 8080 and the flag false. The result contains a number and a boolean. Omitting the optional settings chooses 3000 and false. Passing port zero, text with a suffix or an empty port instead throws a diagnostic naming PORT. The code reports only the problematic key. It never dumps the surrounding environment.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";

function settings(env) {
  const name = env.WORKSPACE?.trim();
  if (!name) throw Error("WORKSPACE");
  const raw = env.PORT ?? "3000";
  if (!/^\d+$/.test(raw)) throw Error("PORT");
  const port = Number(raw);
  if (port < 1 || port > 65535) throw Error("PORT");
  const flag = env.IMPORTS ?? "false";
  if (!["true","false"].includes(flag)) throw Error("IMPORTS");
  return Object.freeze({name, port, imports:flag === "true"});
}

const base = {WORKSPACE:" demo "};
const valid = settings({...base, PORT:"8080", IMPORTS:"false"});
assert.equal(valid.imports,false);
assert.equal(settings({...base,IMPORTS:"true"}).imports,true);
assert.equal(settings({...base,PORT:"65535"}).port,65535);
console.log(JSON.stringify(valid));
console.log("default", settings(base).port);
for (const [input,key] of [
  [{},"WORKSPACE"], [{...base,PORT:"0"},"PORT"],
  [{...base,PORT:"3000ms"},"PORT"], [{...base,PORT:""},"PORT"],
  [{...base,IMPORTS:"yes"},"IMPORTS"]
]) {
  assert.throws(() => settings(input), e => e.message === key);
  console.log("rejected", key);
}
assert.throws(() => { valid.port = 9; }, TypeError);
```

```text
{"name":"demo","port":8080,"imports":false}
default 3000
rejected WORKSPACE
rejected PORT
rejected PORT
rejected PORT
rejected IMPORTS
```

## Reading the result

The harness supplies synthetic objects so the result is independent of machine settings. At the service entry point call settings with process.env and start the listener only after a successful return. A failed startup should report a concise reason and set a nonzero exit status. Avoid starting resources before finishing validation.

Freezing this object protects its top-level fields. Nested arrays or objects would still require their own ownership policy. Valid syntax also cannot prove the chosen port is available or a remote dependency reachable. Distinguish configuration checks from readiness checks that require actual resources.

## Interview questions

### Why use nullish coalescing for defaults?

It preserves an explicit empty string so validation can reject it. Logical OR would silently replace that value with the default. Define the desired behavior for each key.

### Should every malformed setting abort startup?

Required settings and settings that change correctness should fail clearly. Optional presentation fields can use documented fallbacks if the service can still honor its contract. Expose the warning without disclosing sensitive values.

### How would configuration reload work?

Parse a complete candidate object, validate related settings together and switch references only on success. Some changes such as a listening address require replacing resources and draining the old instance.

## Revision

Parse settings before side effects. Default absence intentionally, reject malformed text and keep configuration validation distinct from resource readiness.
