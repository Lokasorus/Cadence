{"id": "devops-nonroot", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Non-root execution and permissions", "level": "Intermediate", "tags": ["Let the worker write its report without owning the application", "Docker"], "prerequisites": "Unix permissions and Dockerfile stages", "related": ["devops-permissions", "devops-stages"], "sources": {"Dockerfile reference | Docker Docs": "https://docs.docker.com/reference/dockerfile/", "Building best practices | Docker Docs": "https://docs.docker.com/build/building/best-practices/", "node - Official Image | Docker Hub": "https://hub.docker.com/_/node", "chmod(2) - Linux manual page": "https://man7.org/linux/man-pages/man2/chmod.2.html"}, "date": "2027-01-01", "project": true}

## Let the worker write its report without owning the application

The planner worker runs successfully until a release moves it to the Node image's unprivileged node user. It can load the code but fails to create a result in /app. Someone proposes running the service with administrative rights. Start with a more precise question. Which directory really needs to change while the program runs?

A Linux process has numeric user and group identities. When a program opens an existing file the kernel checks traversal and requested file permissions. Creating a new name requires rights on its parent directory. Dockerfile USER sets the default identity for subsequent run instructions and the launched program. An earlier COPY can leave an application directory owned by root even when the final process runs as node.

## Give each path a purpose

Keep /app owned by the builder and readable by the worker. During the build create /reports for output, assign it to node and restrict group and other access. Then drop privileges. A read-only program directory makes accidental source overwrites easier to catch. This does not make the entire container filesystem immutable. Other directories may remain writable.

The diagram depicts decisions for one process. A valid report write and a denied application write are both acceptance conditions. The test belongs inside the final image because a host developer account may have entirely different privileges.

```dot
"Build as root" -> "/app" [label="readable code"]
"Build as root" -> "/reports" [label="node owner"]
"Run as node" -> "/app" [label="read only"]
"Run as node" -> "/reports" [label="create result"]
"/reports" -> "Read back 2"
```

## Worked example

Assume /app is root-owned mode 0755. The worker uses the other digit five. It can read the directory and traverse it but cannot create an entry there. The reports directory uses 0700 and node is its owner. Seven supplies read, write and search. Store a count of two there and read it back.

Build `docker build -t planner-report:lab .` and run `docker run --rm planner-report:lab`. Expect a nonzero UID and a report of two. Inspect the paths with `docker run --rm planner-report:lab ls -ld /app /reports`. As a controlled failure use `docker run --rm --read-only planner-report:lab`. With no writable reports mount the write must fail. Restore the normal run and remove the tag with `docker image rm planner-report:lab`.

## Implementation

Use a fresh copy of `course/examples/devops-nonroot` or save all listed files with their relative paths in an empty directory. Install `python -m pip install dockerfile-parse==2.0.1` and use Node.js 26.7 on PATH. The separate engine exercise requires Docker with Linux containers. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
report round trip 2
missing directory detected
```

## Reading the result

The Python check executes the reporting logic in a temporary directory. Its second case distinguishes a missing directory from denied access. The UID and /app restrictions run only inside the container command. A read-only filesystem can yield EROFS even for the correct owner. EACCES suggests inspecting modes and the effective identity.

A mount at /reports obscures the image's directory. Inspect the mounted path's actual ownership if a deployment fails despite a successful standalone run. Prefer provisioning the single output directory correctly over changing permissions recursively on shared content.

## Interview questions

### Can USER change ownership of existing files?

It selects an execution identity. Assign ownership while constructing the directory or copying files. Mounted storage may need separate provisioning.

### Why keep application code root-owned?

A service only reading code needs no permission to replace it. If the program generates a cache, isolate that cache in a designated path.

### How would you support a read-only root filesystem?

Mount a narrowly scoped writable directory for necessary output and temporary files. For durable reports use persistent storage and test replacement. Check with the same runtime identity and mount settings used by the deployment.

## Revision

Distinguish identity from ownership. Check parent rights for creation. Keep code and generated output separate. Recheck permissions after mounting storage.
