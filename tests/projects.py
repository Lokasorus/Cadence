"""Rebuild each trusted lesson in a disposable folder using only listed files."""
import json
import subprocess
import sys
import tempfile
import shutil
import re
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from browser_examples import render


_prepared = False


def prepare_database():
    """Separate a potentially slow first binary download from expected output."""
    global _prepared
    if not _prepared:
        subprocess.run(["node", "--input-type=module", "-e",
            'import { MongoBinary } from "mongodb-memory-server-core";'
            'await MongoBinary.getPath({version:"8.3.16"});'],
            cwd="course", check=True, timeout=1800)
        _prepared = True


def serve_application(work, key):
    """Exercise a disposable local Express server behind the built client."""
    server = subprocess.Popen(["node", "server.mjs"], cwd=work, stdin=subprocess.PIPE,
                              stdout=subprocess.PIPE, text=True)
    reader = ThreadPoolExecutor(max_workers=1)
    try:
        url = reader.submit(server.stdout.readline).result(timeout=30).strip()
        assert re.fullmatch(r"http://127\.0\.0\.1:\d+", url), key
        check = work / "check.py"
        if check.exists():
            subprocess.run([sys.executable, "check.py", url], cwd=work,
                           timeout=90, check=True, stdout=subprocess.PIPE)
        return render(work / "dist", None, key, url)
    finally:
        server.stdin.close()
        try:
            if "mongodb-memory-server-core" in (work / "package.json").read_text("utf8"):
                server.wait(timeout=10)
        finally:
            if server.poll() is None:
                server.terminate()
                server.wait(timeout=10)
            reader.shutdown()
            server.stdout.close()


def exercise(root, key):
    base = Path("course/examples") / key
    manifest = json.loads((base / "lesson.json").read_text("utf8"))
    entry = manifest["entry"]
    assert entry in manifest["files"]
    for name in manifest["files"]:
        path = root / name
        assert path.resolve().is_relative_to(root.resolve())
        path.parent.mkdir(parents=True, exist_ok=True)
        source = base.parent / "_shared" if name in manifest.get("shared", []) else base
        path.write_bytes((source / name).read_bytes())
    if key in {"devops-planner", "devops-pipeline", "devops-kind"}:
        planner = Path("course/examples/mern-planner")
        for f in ("package.json", "index.html", "main.jsx", "server.mjs", "check.py"):
            target = root / ("browser.py" if f == "check.py" else f)
            assert target.read_text("utf8") == (planner / f).read_text("utf8"), f
    if key in {"devops-pipeline", "devops-kind"}:
        packaging = ["Dockerfile", ".dockerignore"]
        if key == "devops-pipeline":
            packaging.append("compose.yaml")
        for f in packaging:
            assert (root / f).read_text("utf8") == (base.parent / "devops-planner" / f).read_text("utf8")
    for file in manifest["files"]:
        if file.endswith(".pq"):
            subprocess.run(["node", "course/check-powerquery.cjs", str(root / file)],
                           check=True, timeout=30)
    if manifest["runtime"] == "python":
        return subprocess.check_output([sys.executable, entry], cwd=root,
                                       text=True, timeout=90).strip()
    if manifest["runtime"] == "browser":
        assert entry == "index.html"
        return render(root, (root / entry).read_text("utf8"), key)
    if manifest["runtime"] == "npm":
        return subprocess.check_output(["node", entry], cwd=root, text=True, timeout=45).strip()
    if manifest["runtime"] in {"vite", "react", "node", "full", "integration"}:
        # Stage under course so Node resolves the exact tools installed by npm ci.
        with tempfile.TemporaryDirectory(dir=Path("course").resolve()) as tmp:
            work = Path(tmp)
            shutil.copytree(root, work, dirs_exist_ok=True)
            package = json.loads((work / "package.json").read_text("utf8"))
            for dep, version in (package.get("dependencies", {}) | package.get("devDependencies", {})).items():
                info = work.parent / "node_modules" / dep / "package.json"
                assert json.loads(info.read_text("utf8"))["version"] == version, dep
            if "mongodb-memory-server-core" in package.get("dependencies", {}):
                prepare_database()
            if manifest["runtime"] == "integration":
                return subprocess.check_output([sys.executable, entry], cwd=work,
                                               text=True, timeout=150).strip()
            if manifest["runtime"] == "node":
                return subprocess.check_output(["node", entry], cwd=work, text=True, timeout=60).strip()
            command = ["node", entry]
            if manifest["runtime"] in {"react", "full"}:
                assert entry == "index.html"
                command = ["node", str(work.parent / "node_modules/vite/bin/vite.js"), "build"]
            subprocess.run(command, cwd=work, check=True, timeout=45, stdout=subprocess.PIPE)
            if manifest["runtime"] == "full":
                return serve_application(work, key)
            dist = work / "dist"
            return render(dist, (dist / "index.html").read_text("utf8"), key)
    raise ValueError(manifest["runtime"])
