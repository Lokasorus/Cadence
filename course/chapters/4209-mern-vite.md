{"id": "mern-vite", "p": "mern", "g": "MERN full stack", "module": "TypeScript and tooling", "title": "Vite builds and environment variables", "level": "Intermediate", "tags": ["See which build settings reach a browser", "TypeScript and tooling"], "prerequisites": "ES modules, npm and browser execution", "related": ["mern-lock", "mern-values"], "sources": {"Env Variables and Modes | Vite": "https://vite.dev/guide/env-and-mode", "Building for Production | Vite": "https://vite.dev/guide/build"}, "date": "2027-01-01", "project": true}

## See which build settings reach a browser

The planner needs a default page size of twenty. A build supplies 20 as an environment value. The UI computes the next limit as 201. The value looked numeric in the deployment settings but arrived in client code as text. A separate concern is whether unrelated server settings have also reached the client.

Vite builds a browser application starting from an HTML entry and its module imports. During a production build it can replace known import.meta.env expressions with values. Custom variables using the default VITE_ prefix are intended for the client. Treat them as public. A value baked into a static asset will not change when the server process later gets a different environment.

## Separate mode from build behavior

The program requests a production build in a mode named training. A mode is a configuration label. Its name alone does not switch the build into the development server. Here we provide the environment directly and disable environment file loading to keep the experiment reproducible. A synthetic unprefixed marker lets us inspect the built JavaScript without using a real credential.

```dot
"Build process" -> "Vite" [label="training mode"]
"Public size" -> "Vite" [label="string 20"]
"Private fixture" -> "Omitted" [label="no prefix"]
"Vite" -> "Bundled JS" [label="replace expressions"]
"Bundled JS" -> "Browser" [label="parse then add"]
```

## Worked example

The page reports mode training and raw type string. A digit check accepts 20, explicit conversion creates a number and adding one gives 21. Missing input, zero and a number followed by a letter fall back to ten. The boundary value 100 is allowed. Reading the unprefixed property yields undefined. The build also searches the generated JavaScript for the fixture's literal value.

## Implementation

Use Node.js 26.7 and npm 11.19. Copy the files below from `course/examples/mern-vite` or recreate them in a new folder. Run `npm install` and `node build.mjs` there. Serve the generated directory using `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/index.html` in Chrome. Stop with Ctrl+C and discard the copy.

@@project

```text
training string 21 undefined
```

## Reading the result

The built HTML references generated assets. Serving the original index with an ordinary file server would skip the transformation and break the environment reads. Inspect the served document and asset paths if output differs. Change the fixture to 101 and rebuild. The fallback yields 11 after addition. Editing only the build script without rebuilding leaves the old page unchanged.

The marker assertion checks one specific exposure path. Other plugins, explicit substitutions or source code can still include sensitive values. Keep actual credentials out of frontend builds entirely. For public settings that must change without rebuilding, load a validated configuration document at startup and handle its extra request and failure modes.

## Interview questions

### Why reject 3x instead of calling parseInt?

Prefix parsing accepts a partial number. The setting is intended to be a complete decimal value. If units are allowed, specify them in the grammar.

### Can the same built files serve several environments?

Yes when settings are identical or supplied at runtime. A value frozen during the build requires separate builds or a new delivery mechanism.

### What if an older page references a removed hashed asset?

A cached document can outlive its files. Publish new assets before switching HTML and keep old assets through the cache transition. Test reloads after a deployment.

## Revision

Distinguish build-time replacement from runtime configuration. Parse public strings, inspect generated assets and test the actual production output.
