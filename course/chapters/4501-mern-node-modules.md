{"id": "mern-node-modules", "p": "mern", "g": "MERN full stack", "module": "Node.js backend", "title": "Node runtime and module loading", "level": "Intermediate", "tags": ["Load an existing CommonJS helper in a new Node service", "Node.js backend"], "prerequisites": "JavaScript module boundaries and callbacks", "related": ["mern-modules", "mern-closures"], "sources": {"Modules: CommonJS modules | Node.js v26.15.1 Documentation": "https://nodejs.org/api/modules.html", "Modules: ECMAScript modules | Node.js v26.15.1 Documentation": "https://nodejs.org/api/esm.html", "Modules: `node:module` API | Node.js v26.15.1 Documentation": "https://nodejs.org/api/module.html"}, "date": "2027-01-01", "project": true}

## Load an existing CommonJS helper in a new Node service

A planner service moves to ECMAScript modules. Its old label formatter still uses module.exports. Moving that source into a file named formatter.js under a package marked type module causes a runtime error because the file is now interpreted as an ES module. Before rewriting working code, determine which loader the runtime will use.

Node supplies a JavaScript engine, built-in APIs and rules for resolving modules. A built-in specifier such as node:assert/strict names functionality shipped with the runtime. A relative import names a file from the importing module's location. The .mjs extension explicitly selects ECMAScript modules. The .cjs extension selects CommonJS. A nearby package.json type field can determine how ordinary .js files are interpreted.

## Cross one boundary deliberately

CommonJS publishes through module.exports. An ES module can receive that exported value as a default import. The helper below exposes two functions that share one private counter. To verify what is shared, create a require function anchored at the ES module URL and load the same CommonJS file using its resolved path. The diagram illustrates two access routes to the same exported object in this process.

```dot
"main.mjs" -> "Default import" [label="ES loader"]
"main.mjs" -> "createRequire" [label="anchor at import.meta.url"]
"Default import" -> "formatter.cjs" [label="exports"]
"createRequire" -> "formatter.cjs" [label="same file"]
"formatter.cjs" -> "Private counter" [label="successful formats"]
```

## Worked example

At startup the counter is zero. Format Grid through the default import and observe one through the require result. Submit a blank title through the legacy route. It throws before incrementing. Format DOM next and the shared total becomes two. A missing relative dependency is checked separately so a resolution failure cannot masquerade as a title validation problem.

## Implementation

Copy all files below into an empty directory or take a temporary copy of `course/examples/mern-node-modules`. With Node.js 26.7 and npm 11.19, run `npm install` then `node main.mjs` in that folder. Remove the lab copy after the checks.

@@project

```text
GRID 1
DOM 2
```

## Reading the result

Rename the helper to .js and change both references while retaining the package type. The CommonJS variable module is unavailable in that ES module scope. Restore .cjs or deliberately convert the helper to an ES export and update both consumers.

The require call is a compatibility probe. In a new service use a single ordinary import where possible. Module caching saves repeated initialization but also retains mutable state. This counter is useful for demonstrating process-local behavior. It would be unsafe as a score for multiple independent learners. Put per-request state in explicitly created objects and store shared business totals durably.

## Interview questions

### Why use a default import for this helper?

It represents the CommonJS export value directly. Named export detection relies on patterns the loader can recognize. Dynamically added fields may be unavailable as named imports.

### Why can a file exist yet fail to import?

Relative ESM file specifiers normally need the full extension. Check the importing file's location and package type. Changing the process working directory rarely fixes a wrong module-relative path.

### Would two Node processes share the same counter?

Each runs its own module instances. Even two copies of a dependency in one application may resolve to different paths. Use an external store for totals that span instances.

## Revision

Identify the runtime, package type and extension before changing imports. Keep legacy boundaries explicit and verify shared identity separately from durable state.
