{"id": "ai-docker", "p": "ai", "g": "Generative AI", "title": "Docker", "level": "Intermediate", "tags": ["Build a minimal container for an offline inference worker", "Production"], "prerequisites": "Local inference, process startup and container basics", "related": ["ai-deploy", "opt-local", "ai-api"], "sources": {"Docker · Building best practices": "https://docs.docker.com/build/building/best-practices/", "Docker · Dockerfile reference": "https://docs.docker.com/reference/dockerfile/"}, "date": "2027-01-01", "module": "Production"}

## Build a minimal container for an offline inference worker

An inference worker works on a developer laptop because an old virtual environment contains a missing dependency. It fails in staging because the runtime differs. A container image packages the runtime, installed dependencies and application files into a versioned artifact. It still relies on the host kernel and available devices, and a large model can require separate storage and memory planning.

## Decide what belongs in an image

Keep the build context small. Copy the necessary application files explicitly. A project that installs Python dependencies can copy the lock file first so edits to the worker do not invalidate the dependency layer. Choose a trusted base, use a tested version and pin a reviewed digest for a reproducible release. Rebuild deliberately when runtime updates are needed.

A small model may ship as part of an image. A large checkpoint can be mounted read-only under a versioned path or staged separately and verified before readiness. A mutable file named latest can make the same image behave differently across machines. Keep model identity and runtime version visible in deployment metadata.

## Define a process contract

This example creates a batch worker that accepts a JSON object on standard input and writes one JSON classification to standard output. It uses a small fixed linear decision rule over word counts. A non-interactive container needs an explicit command, a known working directory and a non-root runtime identity. No credentials or network connection are needed.

```dot
"Worker source" -> "Local contract test"
"Worker source" -> "Small build context"
"Small build context" -> "Docker image"
"Docker image" -> "Read-only worker"
"Local contract test" -> "Compare JSON output"
"Read-only worker" -> "Compare JSON output"
```

## Worked example

Run the program in an empty directory. It creates a new subdirectory with a worker, Dockerfile and build exclusions. The script first tests the same worker in a local Python subprocess. If the optional --docker flag is present, it also invokes Docker to build the image and run a disposable container. Use that option only on a machine with Docker and access to the selected base image.

## Implementation

Save as `ai-docker.py` and run `python ai-docker.py` with Python 3.11 or newer.

```python
from pathlib import Path
import json
import subprocess
import sys
import tempfile

worker = '''import json, sys
row = json.load(sys.stdin)
words = row["text"].lower().split()
scores = [words.count("explain"), words.count("schedule")]
label = "review" if scores[0] == scores[1] else ("study" if scores[0] > scores[1] else "plan")
print(json.dumps({"label": label}))
'''
dockerfile = '''FROM python:3.12-slim
WORKDIR /app
COPY worker.py /app/worker.py
USER 10001:10001
ENTRYPOINT ["python", "-B", "/app/worker.py"]
'''
folder = Path(tempfile.mkdtemp(prefix="worker-", dir=".")).resolve()
(folder / "worker.py").write_text(worker, encoding="utf8")
(folder / "Dockerfile").write_text(dockerfile, encoding="utf8")
(folder / ".dockerignore").write_text("*\n!worker.py\n!Dockerfile\n", encoding="utf8")

def check(cmd):
    for text, expected in [("explain graphs", "study"), ("schedule OS", "plan"),
                           ("explain schedule", "review")]:
        raw = json.dumps({"text": text})
        reply = subprocess.check_output(cmd, input=raw, text=True, cwd=folder, timeout=30)
        assert json.loads(reply) == {"label": expected}

check([sys.executable, "-B", "worker.py"])
print("local worker passed")
if "--docker" in sys.argv:
    subprocess.run(["docker", "build", "-t", "cadence-demo-worker:1", "."],
                   check=True, cwd=folder)
    check(["docker", "run", "--rm", "-i", "--network=none", "--read-only",
           "cadence-demo-worker:1"])
    print("container worker passed")
```

```text
local worker passed
```

## Reading the result

The default run verifies all three outcomes locally and leaves the generated build context for inspection. The Docker path forwards standard input with the interactive input flag, disables container networking and mounts the root filesystem read-only. Python's -B flag suppresses bytecode writes. The build itself can require network access to obtain the base image. The displayed output covers the local path only.

The floating Python minor-version tag is convenient for this exercise and can change over time. Resolve a reviewed base digest for a release. A real model worker will need additional pinned runtime dependencies and possibly explicitly writable temporary storage. A read-only flag alone does not make arbitrary model artifacts trustworthy.

## Bring the exercise to production

Test model load, memory usage and startup time in the exact deployment image. Keep runtime credentials outside image layers and restrict access to mounted artifacts. Use resource limits and cancellation. The one-shot process here exits after one record. A long-lived API server should load its expensive model once per chosen worker process and expose readiness separately.

## Interview questions

### Why separate model and image revisions?

A mounted checkpoint can change independently from the image. Record both to reproduce a prediction or roll back to a compatible combination.

### Does a container guarantee identical GPU behavior?

The host driver, hardware capability, kernels and runtime configuration still matter. Validate outputs and performance on the target hardware.

### Why compare JSON values instead of output bytes?

Whitespace or key order can differ without changing the contract. Parse the response and verify the required fields and values.

## Revision

Minimize the build context, define an explicit worker interface and test the same cases locally and in the image. Record exactly which path ran.
