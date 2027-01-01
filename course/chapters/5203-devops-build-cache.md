{"id": "devops-build-cache", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Build cache and dependency layers", "level": "Intermediate", "tags": ["Keep a title change from reinstalling dependencies", "Docker"], "prerequisites": "Dockerfile basics and npm scripts", "related": ["devops-context", "devops-tags"], "sources": {"Optimize cache usage in builds | Docker Docs": "https://docs.docker.com/build/cache/optimize/", "Dockerfile reference | Docker Docs": "https://docs.docker.com/reference/dockerfile/", "npm-ci | npm Docs": "https://docs.npmjs.com/cli/v11/commands/npm-ci/", "How image layers and the build cache work | Docker Learn": "https://docs.docker.com/get-started/docker-concepts/building-images/understanding-image-layers/"}, "date": "2027-01-01", "project": true}

## Keep a title change from reinstalling dependencies

Every change to a planner heading spends most of its build time installing packages. The naive recipe copies the whole project into the installation directory first. The heading changes that copy, the install step receives a new parent filesystem and the builder cannot simply return the old result.

A build cache stores reusable results of previous steps. For this linear recipe think of a step as having a parent result, an instruction and selected file inputs. Changing a copied file's content changes that step's inputs. Separate the infrequently changing package description and dependency lock from the frequently changing source code. Run npm ci between those two copies. A later source edit can then reuse an earlier install on a warm builder.

## Read the boundary

The diagram shows what the installer actually depends on. A local package supplies a prefix for the planner. Its contents also belong before the install boundary. Copying only the root manifests would break this local dependency. A cache mount for downloaded archives solves a different problem. It can reduce download work when an installation really does have to run.

```dot
"Root manifests" -> "npm ci"
"Local prefix package" -> "npm ci"
"npm ci" -> "Copy title code"
"Heading edit" -> "Copy title code"
"Copy title code" -> "Run planner"
```

## Worked example

Assume a cold installation of 30 seconds and a later source step of two seconds. For four independent heading edits after the cold build, a complete reinstall would cost 128 seconds. Reusing the installation would cost about eight seconds if cache lookup time were negligible. These are illustrative costs. Observe actual timings with your own builder.

Use npm 11.19 and run `npm install --package-lock-only --offline --ignore-scripts` at the root first. The only dependency is the supplied directory. Run `docker build --progress=plain -t planner-prefix:lab .` twice, then edit Grid in main.mjs and build again. Look for a cached install and a fresh source copy. Run `docker run --rm planner-prefix:lab` and remove the tag with `docker image rm planner-prefix:lab`.

## Implementation

Use a fresh copy of `course/examples/devops-build-cache` or save all listed files with their relative paths in an empty directory. Install `python -m pip install dockerfile-parse==2.0.1` and use Node.js 26.7 on PATH. The separate engine exercise requires Docker with Linux containers. Use the original title for the local check. It generates its own lock before installing. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
Study Grid
Study Flex
inconsistent dependency rejected
```

## Reading the result

Two different headings work with one installed dependency. The deliberate version change cannot be satisfied by this locked offline fixture. Review the npm error and restore the original manifests. In normal development regenerate and review a lock when intentionally changing dependencies. Commit it alongside the package description.

The local check exercises npm and the program. Builder reuse still requires inspecting the Docker progress output. A remote worker with no imported cache can miss even if the recipe is perfectly ordered. Never make correctness depend on a warm cache.

## Interview questions

### Why copy the lock as well as package.json?

The manifest describes allowed inputs while the lock records a selected graph. A lock change must invalidate installation even if the declared range stays constant.

### Would a cache mount fix a missing local dependency?

No. The installer needs the directory in its filesystem. Supply it before installation. Archives can be cached separately when the registry is involved.

### How would you evaluate an optimization?

Compare cold, unchanged, source-only and dependency-changing builds with equivalent outputs. Include cache transfer time on ephemeral runners. Keep a cold build in validation to uncover hidden assumptions.

## Revision

List the install inputs. Copy them first. Isolate source changes. Distinguish the result cache from downloaded packages and check a cold build.
