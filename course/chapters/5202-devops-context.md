{"id": "devops-context", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Dockerfile instructions and build context", "level": "Beginner", "tags": ["Why a file beside the Dockerfile can still be missing", "Docker"], "prerequisites": "Directories and Node.js scripts", "related": ["devops-images", "mern-paths"], "sources": {"Build context | Docker Docs": "https://docs.docker.com/build/concepts/context/#dockerignore-files", "Dockerfile reference | Docker Docs": "https://docs.docker.com/reference/dockerfile/", "Checking your build configuration | Docker Docs": "https://docs.docker.com/build/checks/"}, "date": "2027-01-01", "project": true}

## Why a file beside the Dockerfile can still be missing

A developer puts a Dockerfile in a packaging folder and runs the build from there. The command fails on COPY even though a colleague can see the source in the repository. The builder has a defined set of inputs called the build context. Selecting a Dockerfile chooses instructions. Selecting the context chooses which local files those instructions may use.

Start with the smallest release directory. A source folder contains a planner label and a tiny renderer. A packaging folder contains the build recipe. The root has a file called .dockerignore that excludes a scratch directory. Specifying `-f packaging/Dockerfile` picks the recipe while the final dot selects the current directory as context. Local COPY sources are resolved relative to that root.

## Trace the destination too

FROM establishes a base. WORKDIR selects the working directory for later commands and relative destinations. COPY places the source bytes in that filesystem. CMD stores the default program for launch. If you copy the label into a different folder the build may succeed while the application still fails at runtime. Use an explicit file list and verify the program from its eventual directory.

In the diagram the scratch file stops at the context boundary. The recipe selects just two files. Keeping unrelated assets outside the context reduces accidental inclusion and unnecessary work. An ignore rule alone cannot turn an inappropriate source tree into a safe place to keep private material.

```dot
"Project root" -> "Context filter"
"Context filter" -> "Excluded" [label="scratch"]
"Context filter" -> "COPY" [label="src files"]
"Recipe" -> "COPY" [label="-f"]
"COPY" -> "/app"
"/app" -> "Render label"
```

## Worked example

Open the project root. The renderer expects label.txt in its working directory. With packaging as context, the source paths src/show.mjs and src/label.txt are both missing. With the root selected, copy their basenames into /app and run Node from there. The result is Planner lab.

On a disposable Docker host try `docker build -f packaging/Dockerfile -t planner-label:lab packaging` to reproduce the missing source. Correct the last argument with `docker build -f packaging/Dockerfile -t planner-label:lab .`. Run `docker run --rm planner-label:lab` and finish with `docker image rm planner-label:lab`.

## Implementation

Use a fresh copy of `course/examples/devops-context` or save all listed files with their relative paths in an empty directory. Install `python -m pip install dockerfile-parse==2.0.1` and use Node.js 26.7 on PATH. The separate engine exercise requires Docker with Linux containers. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
missing from packaging 2
Planner lab
missing runtime label detected
```

## Reading the result

The preflight checks a narrow, whitespace-separated COPY and the declared ignore entry. It stages the two selected inputs and runs the real renderer. It does not implement the Docker ignore pattern language. Let the builder verify filtering for wildcards, negations and recipe-specific files.

A missing source during COPY directs attention to the context, file name case and exclusions. The final ENOENT instead comes from Node after staging. Inspect the destination and startup directory before changing the build context again.

## Interview questions

### What does the last dot mean?

It selects the current directory as build context. A recipe chosen from a subdirectory can still use that root.

### Why avoid copying everything?

It couples releases to unrelated files and increases the risk of shipping local artifacts. A deliberately prepared small context makes a broad copy easier to review.

### What if several packages share one library?

Select a common context containing the library, limit inputs and copy the required paths explicitly. For independently released libraries a versioned dependency can give cleaner ownership at the cost of a packaging step.

## Revision

Identify the recipe, context root and runtime working directory separately. Inspect exclusions. Diagnose build-time and runtime failures at their own boundaries.
