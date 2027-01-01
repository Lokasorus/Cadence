{"id": "devops-images", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Images layers and containers", "level": "Beginner", "tags": ["Where did the planner counter go?", "Docker"], "prerequisites": "Processes, paths and Node.js", "related": ["devops-processes", "devops-tags"], "sources": {"What is a container? | Docker Learn": "https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-an-image/", "How image layers and the build cache work | Docker Learn": "https://docs.docker.com/get-started/docker-concepts/building-images/understanding-image-layers/", "Dockerfile reference | Docker Docs": "https://docs.docker.com/reference/dockerfile/", "docker container diff | Docker Docs": "https://docs.docker.com/reference/cli/docker/container/diff/", "docker container run | Docker Docs": "https://docs.docker.com/reference/cli/docker/container/run/", "node - Official Image | Docker Hub": "https://hub.docker.com/_/node", "dockerfile-parse · PyPI": "https://pypi.org/project/dockerfile-parse/"}, "date": "2027-01-01", "project": true}

## Where did the planner counter go?

The export worker records a run count in a file. Restart the stopped container and the count advances. Replace it using the same image and the next export starts at one again. Both launches ran the same program. The surprising part is which filesystem belonged to the program.

An image packages filesystem changes and configuration such as the working directory and default command. A layer represents changes relative to an earlier filesystem view. The runtime can share immutable image data across containers. A container pairs the selected image with its own writable state and a process configuration. Its main process can start, finish and start again while that container still exists.

## Identify the owner of a write

Imagine the image contains a program and no counter. The first write creates a file visible in one container. Starting a second container from that image gives it another writable layer. Removing the first container discards its private changes. Use a database or a deliberately mounted volume for durable state. Baking an initial file into the image supplies starting contents, never a shared mutable counter.

The branches in the diagram share a base. Follow the private files separately. An image digest pins the base bytes here so differences in the two runs have a narrower set of explanations.

```dot
"Node image" -> "Counter program" [label="COPY"]
"Counter program" -> "Container A"
"Counter program" -> "Container B"
"Container A" -> "1 then 2" [label="restart"]
"Container B" -> "1" [label="fresh"]
```

## Worked example

Use a fresh disposable engine with the example names unused. Build with `docker build -t planner-count:lab .` and run `docker run --name planner-count-a planner-count:lab`. The expected count is one. Inspect `docker diff planner-count-a` for the added file under /tmp. Run `docker start -a planner-count-a` for two. Now `docker run --rm planner-count:lab` should give one. Remove your stopped instance with `docker rm planner-count-a` and the image tag with `docker image rm planner-count:lab`.

The engine-free check below parses the Dockerfile and runs the actual command in isolated host directories. The first directory is reused twice and the second starts empty. It also checks a damaged counter file. This establishes the program's dependency on previous state independently of the container experiment.

## Implementation

Use a fresh copy of `course/examples/devops-images` or save all listed files with their relative paths in an empty directory. Install `python -m pip install dockerfile-parse==2.0.1` and use Node.js 26.7 on PATH. The separate engine exercise requires Docker with Linux containers. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
A 1
A 2
B 1
damaged counter rejected
```

## Reading the result

The local trace demonstrates a dependency on the working directory. The Docker commands test the corresponding storage boundary. The private working files vanish automatically from the host test. Exporting a new image on every increment would retain unnecessary layers and make concurrent updates difficult to reconcile.

The worker assumes one writer. Two simultaneous processes could both read one and store two. A shared volume alone would preserve that race. Use an atomic database increment for a counter that must survive independent workers.

## Interview questions

### Is an exited container already gone?

It normally remains until removal. Automatic removal changes that behavior, so check the run options before relying on a restart.

### Why can deleting a large file in a later build step leave an image large?

Earlier layers still carry those bytes. Avoid adding them or keep build-only outputs in another stage.

### How would you test that replacement is safe?

Write a known record, replace the worker and read the record through the normal interface. If two replicas update it, add a concurrent write test against the actual persistence mechanism.

## Revision

Image layers are shared inputs. Each container owns its private changes. Distinguish restart, removal and replacement. Test data durability separately.
