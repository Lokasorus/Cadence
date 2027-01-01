{"id": "devops-ci-image", "p": "devops", "g": "DevOps and testing", "module": "Continuous integration", "title": "Build and check a container image", "level": "Intermediate", "tags": ["Test the image that would actually ship", "Continuous integration"], "prerequisites": "Docker build and workflow steps", "related": ["devops-nonroot", "devops-reproducible", "devops-images"], "sources": {"Test before push with GitHub Actions | Docker Docs": "https://docs.docker.com/build/ci/github-actions/test-before-push/", "docker buildx build | Docker Docs": "https://docs.docker.com/reference/cli/docker/buildx/build/", "docker container run | Docker Docs": "https://docs.docker.com/reference/cli/docker/container/run/", "docker container inspect | Docker Docs": "https://docs.docker.com/reference/cli/docker/container/inspect/", "GitHub - rhysd/actionlint: :octocat: Static checker for GitHub Actions workflo": "https://github.com/rhysd/actionlint"}, "date": "2027-01-01", "project": true}

## Test the image that would actually ship

A planner summary script passes on the runner. The final image copies the wrong filename. The build succeeds because COPY found a real file, but the configured command fails as soon as a container starts. A host test establishes the source behavior. A release check also needs to cross the packaging boundary.

Build an image with a commit-specific local tag. Ask the local image store for its immutable image ID and execute that ID. A tag can be reassigned, especially on shared workers. The ID selects a particular local artifact. A registry manifest digest is another identifier with a different scope. A local ID alone is insufficient to tell a different machine what to pull.

## Exercise the runtime defaults

Run the final image with its default user, working directory and command. Supply a small fixed fixture through the build context and compare the complete output. Invoking a shell and manually supplying the correct script path would bypass the broken default. A second run deliberately changes the input path to a missing file. Check the process exit code so engine errors cannot masquerade as an application rejection.

The diagram follows the built ID through both test runs. Neither step requires a registry login. The final cleanup on the disposable worker removes only the tag created for this job.

```dot
"Source and fixture" -> "Docker build"
"Docker build" -> "Image ID"
"Image ID" -> "Default command" [label="exit 0"]
"Image ID" -> "Missing file" [label="exit 2"]
"Default command" -> "Check 1 of 2"
"Missing file" -> "Check diagnostic"
```

## Worked example

With Grid complete and Flex open the expected output is 1 of 2. The second run sets TASK_FILE to absent.json. The program maps a missing file to a fixed error and exits two. A Docker launch problem with a different exit status should still fail the test.

On a disposable Linux container host run `docker build -t planner-check:lab .`, `docker run --rm planner-check:lab` and `docker run --rm -e TASK_FILE=absent.json planner-check:lab`. Inspect the last command's status before running anything else. Finish with `docker image rm planner-check:lab`. The workflow derives its name automatically from the revision.

## Implementation

Use a fresh copy of `course/examples/devops-ci-image` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5` and place actionlint 1.7.12 on PATH. For a hosted exercise use the shown paths at the root of a separate disposable repository with Actions enabled. The local test reads the workflow and uses static checks without contacting a runner. Install `python -m pip install dockerfile-parse==2.0.1` and Node.js 26.7 for the host check. Only the engine exercise runs containers. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
0 1 of 2
2 missing task file
```

## Reading the result

The local harness reconstructs the listed files in an empty folder and launches the declared command. It catches an undeclared source dependency. It cannot verify that the image's user can read those files or that the architecture matches the runner. Run the engine check before relying on those properties.

The explicit status comparison matters because negating the whole negative command would accept any error. A missing image, unavailable daemon and application-level failure deserve different diagnostics. Keep build metadata with the tested revision if a later stage will promote the artifact.

## Interview questions

### Why test the default command?

Deployment normally relies on it. An override can accidentally hide a broken entry point. Add override tests only when those modes are supported.

### Can a tag identify a release permanently?

Tags are convenient names that can move unless policy prevents it. Record the immutable registry digest for cross-machine use and retain the tested artifact.

### How would you extend this to several target architectures?

Build a separate platform artifact and run each on a suitable runner. Record which combinations ran natively or under emulation. Check the final multi-platform manifest refers to those tested outputs.

## Revision

Build once per candidate. Exercise the runtime defaults. Verify both the normal result and a specific error. Preserve the identity of what was tested.
