{"id": "devops-volumes", "p": "devops", "g": "DevOps and testing", "module": "Docker", "title": "Volumes and persistent data", "level": "Intermediate", "tags": ["Make a record survive a replacement", "Docker"], "prerequisites": "Container replacement and paths", "related": ["devops-images", "devops-networks"], "sources": {"Volumes | Docker Docs": "https://docs.docker.com/engine/storage/volumes/", "Bind mounts | Docker Docs": "https://docs.docker.com/engine/storage/bind-mounts/", "Define services in Docker Compose | Docker Docs": "https://docs.docker.com/reference/compose-file/services/", "docker compose down | Docker Docs": "https://docs.docker.com/reference/cli/docker/compose/down/"}, "date": "2027-01-01", "project": true}

## Make a record survive a replacement

A learner saves a task and sees it after restarting the API. A later recreation loses every task. The team had mounted a directory into the API, while MongoDB actually wrote the data in its own container. Decide where the durable write occurs before attaching storage.

A named volume is managed by Docker and can be attached to a replacement container. A bind mount exposes a particular host path. A bind is useful for supplying a local read-only script. A named volume is useful when the engine should manage the storage location. A writable layer belongs to one container and disappears with it. A volume has a separate lifecycle and still needs a backup strategy.

## Follow the data path

A mount makes its contents visible at the destination and hides the underlying view there. With an initially empty volume Docker can copy existing image contents from that location. Keep initial data explicit so an accidental seed does not look like a successful restore. A changed Compose project name can select a different volume even when the logical key in the YAML stays the same.

In the picture a writer and a verifier run at different times. The verifier mounts the same volume read-only. This proves that the durable record can be read without requiring another write. The script uses a single JSON file to make the storage boundary easy to inspect.

```dot
"Write Grid" -> "/data/task.json"
"/data/task.json" -> "Named volume"
"Named volume" -> "Fresh reader" [label="read only"]
"Fresh reader" -> "Grid revision 1"
"Fresh project" -> "Other volume" [label="empty"]
```

## Worked example

Use only a fresh, disposable project named plannervol. Run `docker compose -p plannervol run --rm reader` first. Expect an empty result. Run `docker compose -p plannervol run --rm writer` and then `docker compose -p plannervol down`. The writer is gone and the named volume remains. A new `docker compose -p plannervol run --rm reader` should return Grid revision 1.

Inspect `docker volume inspect plannervol_records`. Once the demonstration record is disposable, `docker compose -p plannervol down -v` removes this project's declared volume. Never use that cleanup on a data-bearing project. Changing the project name instead of deleting a volume gives a separate empty lab.

## Implementation

Use a fresh copy of `course/examples/devops-volumes` or save all listed files with their relative paths in an empty directory. Install `python -m pip install PyYAML==6.0.5`. Use Docker Compose 5.8.1 as `docker compose` or standalone `docker-compose`. Configuration checks work without a running engine. The integration exercise needs a local Linux container engine. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
storage plannerlab_records
different volume detected
```

## Reading the result

The local test validates both configurations with Compose. The second is legal but gives the reader a distinct source. An empty record after that change is a routing symptom. Inspect project, volume name, destination and application path before concluding the bytes have vanished. The writer uses exclusive creation. A second write intentionally fails if the lab was already populated.

A shared file is unsuitable for independent database processes updating the same files concurrently. For the planner, mount storage on the database at its documented destination and connect applications through the database protocol. Test restores into separate storage.

## Interview questions

### Why does down preserve the record here?

A named volume has a separate lifetime unless explicitly removed. An anonymous volume may also remain but may not be reattached automatically.

### When would you use a bind mount instead?

A local script edited on the host is convenient to bind read-only. Depending on a fixed host directory makes a deployment less portable across machines.

### What would you check after an upgrade reports an empty database?

Pause unnecessary writes. Compare project and mount identities, database name and data directory with the previous release. If the original volume is intact, verify it with a compatible restore procedure before reconnecting clients.

## Revision

Trace the writer's real path. Check source, target and access mode. Test recreation separately from restart. Treat volume deletion as data deletion.
