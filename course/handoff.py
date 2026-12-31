"""Package a clean, committed study preview and its matching model brief.

Run from the repository root with Python 3.11+. This checks consistency only.
Run the documented example, reader and Android checks before publishing a build.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import tempfile
from zipfile import ZipFile


def git(*args):
    return subprocess.check_output(["git", *args], text=True).strip()


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="Destination outside the repository")
    args = parser.parse_args()
    target = args.output.resolve()
    root = Path(git("rev-parse", "--show-toplevel")).resolve()
    require(Path.cwd().resolve() == root, "Run in the repository root.")
    require(not target.is_relative_to(root), "Choose a folder outside this checkout.")
    require(not git("status", "--porcelain"), "Commit the reviewed sources and handoff first.")
    revision = git("rev-parse", "HEAD")
    subprocess.run(["node", "course/build.cjs"], check=True)
    require(not git("status", "--porcelain"), "Generated files changed. Review and commit before packaging.")
    apk = Path("app/build/outputs/apk/debug/app-debug.apk")
    require(apk.exists(), "Build the studyPreview variant first.")
    sdk = Path(os.environ.get("ANDROID_HOME", ""))
    build_tools = sdk / "build-tools" / os.environ.get("CADENCE_BUILD_TOOLS", "34.0.0")
    aapt = build_tools / ("aapt.exe" if os.name == "nt" else "aapt")
    signer = build_tools / ("apksigner.bat" if os.name == "nt" else "apksigner")
    require(aapt.is_file() and signer.is_file(), "Set ANDROID_HOME and CADENCE_BUILD_TOOLS.")
    target.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=target) as tmp:
        folder = Path(tmp)
        preview = folder / "Cadence-Study-Preview.apk"
        shutil.copyfile(apk, preview)
        identity = subprocess.check_output([str(aapt), "dump", "badging", str(preview)])
        require(b"package: name='app.cadence.plus.study'" in identity, "Expected the separate study preview.")
        subprocess.run([str(signer), "verify", str(preview)], check=True)
        source = folder / "Cadence-source-handoff.zip"
        subprocess.run(["git", "archive", "--format=zip", "--prefix=Cadence/",
                        "-o", str(source), revision], check=True)
        with ZipFile(source) as files, ZipFile(preview) as app:
            require(files.testzip() is None and app.testzip() is None, "Damaged ZIP or APK.")
            note = files.read("Cadence/MODEL_HANDOFF.md")
            (folder / "MODEL_HANDOFF.md").write_bytes(note)
            js = app.read("assets/chapters.js")
            archived = files.read("Cadence/app/src/main/assets/chapters.js")
            require(js.splitlines() == archived.splitlines(), "APK chapters differ from committed source.")
            for path in Path("app/src/main/assets").rglob("*"):
                if path.is_file() and not any(p.startswith(".") for p in path.parts):
                    key = path.relative_to("app/src/main").as_posix()
                    require(key in app.namelist() and app.read(key) == path.read_bytes(),
                            f"Rebuild the APK to include {key}.")
            articles = json.loads(js.decode("utf8").removeprefix("const chapters = ").strip().removesuffix(";"))
            count = sum(n.startswith("Cadence/course/chapters/") and n.endswith(".md")
                        for n in files.namelist())
            require(count == len(articles) and f"**{count} of ".encode() in note, "Handoff count mismatch.")
        info = dict(commit=revision, chapters=count, sha256={
            p.name: hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(folder.iterdir())
        })
        (folder / "Cadence-checkpoint.json").write_text(json.dumps(info, indent=2) + "\n", encoding="utf8")
        for p in folder.iterdir():
            os.replace(p, target / p.name)
    print(f"Packaged {count} chapters at {revision} in {target}")


if __name__ == "__main__":
    main()
