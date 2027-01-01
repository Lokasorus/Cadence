{"id": "devops-stages", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Multi-stage builds", "level": "Intermediate", "tags": ["Move only the release output into the final image", "Docker"], "prerequisites": "Node scripts and Dockerfile COPY", "related": ["devops-build-cache", "devops-context"], "sources": {"Multi-stage builds | Docker Docs": "https://docs.docker.com/build/building/multi-stage/", "Dockerfile reference | Docker Docs": "https://docs.docker.com/reference/dockerfile/", "Building best practices | Docker Docs": "https://docs.docker.com/build/building/best-practices/"}, "date": "2027-01-01", "project": true}

## Move only the release output into the final image

A planner build transforms a long list of lesson titles into a small search index. The server needs the generated JSON and a reader. Shipping the generator, raw list and build tools alongside them enlarges the release and makes it harder to tell which files the runtime actually requires.

A multi-stage Dockerfile uses multiple FROM instructions. Each stage starts from the specified base and has a separate filesystem history unless it explicitly uses another stage as its base. Give the generator a name. Then select its finished output with COPY --from. The path on the source side is resolved from the named stage's root. The destination uses the current stage's working directory.

## Design an artifact contract

The index will be a JSON array of unique, nonempty titles ordered by JavaScript's default string comparison. The builder trims each input before deduplication. The reader validates the shape before exposing it. A deployment should fail visibly when handed the wrong kind of artifact. A missing or corrupt index should never quietly masquerade as an empty catalogue.

In the drawing only index.json crosses the boundary between stages. The reader enters directly from the build context. In a larger React deployment the analogous output is a dist directory, potentially accompanied by a separate API runtime and production dependencies.

```dot
"titles.txt" -> "Build stage"
"generate.mjs" -> "Build stage"
"Build stage" -> "Runtime" [label="index.json only"]
"read.mjs" -> "Runtime"
"Runtime" -> "Two titles"
```

## Worked example

Read Grid, Flex and a repeated Grid with whitespace. Trimming yields three nonempty strings. A set retains two distinct values. Sorting places Flex before Grid. Build the intermediate stage with `docker build --target generate -t planner-gen:lab .`. Inspect the artifact with `docker run --rm planner-gen:lab cat /work/index.json`.

Build the final stage with `docker build -t planner-index:lab .`. Run `docker run --rm planner-index:lab` and compare the titles. Check the runtime with `docker run --rm planner-index:lab ls /app`. Only the generated index and reader belong there. Remove both tags with `docker image rm planner-gen:lab planner-index:lab`.

## Implementation

Use a fresh copy of `course/examples/devops-stages` or save all listed files with their relative paths in an empty directory. Install `python -m pip install dockerfile-parse==2.0.1` and use Node.js 26.7 on PATH. The separate engine exercise requires Docker with Linux containers. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
["Flex","Grid"]
object rejected
```

## Reading the result

The host check isolates the reader in an empty folder, which catches undeclared dependencies on generator files. It verifies the two titles, a legitimate empty array and an invalid object. It cannot establish the size or platform compatibility of the image. Measure the final image and run it on the target architecture.

Deleting a build tool from a later layer may leave its bytes in a previous layer. Starting a fresh final stage avoids that ancestry. Native libraries require extra care because a copied binary may still depend on libraries present only in the builder.

## Interview questions

### Why name the stage?

A name keeps copy instructions understandable and stable when inserting another stage. Numeric indices change with ordering.

### Why can a copied binary exist and fail to start?

The runtime may lack its interpreter, architecture or shared libraries. Test it in the final image. A JSON file has a simpler portability contract.

### What should CI test after a successful build?

Launch the final artifact with only declared inputs and verify a known request. If a debug stage contains extra tools, passing there alone can conceal a missing runtime dependency.

## Revision

Name build stages. Specify a narrow artifact contract. Verify the smallest runtime independently. Compare the outputs consumers actually use.
