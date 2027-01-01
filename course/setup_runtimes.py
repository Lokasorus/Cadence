"""Create isolated runtimes for the pinned agent framework examples."""
import os
from pathlib import Path
import subprocess
import venv


def setup(group):
    course = Path(__file__).resolve().parent
    folder = course.parent / ".study-envs" / group
    override = os.environ.get("CADENCE_PYTHON_" + group.upper())
    if override:
        if not Path(override).is_file():
            raise FileNotFoundError(override)
        print(f"Using supplied {group} runtime")
        return
    env = dict(os.environ)
    env.pop("PYTHONPATH", None)
    venv.EnvBuilder(with_pip=True).create(folder)
    python = folder / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    subprocess.run([str(python), "-m", "pip", "install", "-r",
                    str(course / f"requirements-{group}.txt")], env=env, check=True)
    subprocess.run([str(python), "-m", "pip", "check"], env=env, check=True)


if __name__ == "__main__":
    for name in ("agents", "adk", "crew", "mcp"):
        setup(name)
