{"id": "mern-lock", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Package managers and lockfiles", "level": "Intermediate", "tags": ["Reproduce an installation and detect manifest drift", "TypeScript and tooling"], "prerequisites": "Node modules and package manifests", "related": ["mern-modules", "mern-strict"], "sources": {"npm-ci | npm Docs": "https://docs.npmjs.com/cli/v11/commands/npm-ci/", "package-lock.json | npm Docs": "https://docs.npmjs.com/cli/v11/configuring-npm/package-lock-json"}, "date": "2027-01-01", "project": true}

## Reproduce an installation and detect manifest drift

A developer adds a helper dependency and commits only package.json. Their existing installation works. A fresh build fails before compiling any code. Start by distinguishing what the project requests from the concrete graph that was resolved when dependencies were installed.

A manifest names direct dependencies and acceptable specifications. A lockfile records a resolved dependency tree, which can include nested packages and integrity information for downloaded archives. An ordinary installation can reconcile changes and write a new lockfile. A clean npm ci installation expects an existing compatible lockfile and fails on a mismatch. It can remove the project's previous node_modules tree. This lab operates entirely in a fresh disposable copy.

## Inspect the smallest possible tree

Use a local package so the registry is unnecessary. The empty string in the lock's packages object denotes the project root. The label directory is a package with its own name and version. The entry under node_modules links the requested name to that directory. No tarball has to be downloaded. A local link does not freeze its source code, so both the lock and the linked source must travel together.

```dot
"Manifest" -> "Compare" [label="requested names"]
"Lockfile" -> "Compare" [label="resolved graph"]
"Compare" -> "Link label" [label="same"]
"Link label" -> "Run import" [label="two lessons"]
"Compare" -> "Reject drift" [label="extra dependency"]
```

## Worked example

The first install finds one matching dependency and links it. Importing the package formats two lessons. The zero case catches a singular/plural error. Now add extra-label pointing at the same folder in the manifest alone. Even though the source folder exists, that new name has no matching locked installation. The second invocation must fail with a consistency diagnostic. The harness verifies the unchanged lock text and restores the original manifest.

## Implementation

Recreate the paths below in an empty temporary folder or copy `course/examples/mern-lock` outside the checkout. Use Node.js 26.7 and npm 11.19 on PATH. Run `node verify.mjs` there. The program runs npm ci twice, including one expected failure. Never put this fixture in an existing application's directory. Delete the temporary copy after the experiment.

@@project

```text
2 lessons
drift rejected
```

## Reading the result

The wrapper captures installation logs and checks the error category. A missing npm executable would also produce a failure, but would fail the diagnostic check. A developer intentionally adding a dependency should regenerate the lock through npm install, inspect the graph change, commit the manifest and lock together and rerun npm ci from a clean copy.

Offline mode is practical here because all dependencies are local. A registry-based project needs the corresponding archives cached or available. Package manager versions, operating systems, native optional dependencies and install flags can affect repeatability. This example disables lifecycle scripts because the local helper requires no build.

## Interview questions

### Why keep a lock when direct versions are exact?

Their dependencies can still use ranges. The lock records the resolved graph. With just this local link it also documents how the name resolves.

### What if a colleague edits label/index.js without changing the version?

The link exposes the new source. The lock is insufficient to reproduce those bytes. Version-control the linked directory or use a versioned immutable distribution.

### How would you cache installs in CI?

Cache package downloads keyed by the lock and relevant runtime or platform details. Run a clean installation to reconstruct the working tree. A stale node_modules cache can hide missing declarations and native incompatibilities.

## Revision

Keep requested and resolved dependencies aligned. Use a clean install to reveal drift. Include linked source and record tool versions and flags.
