from pathlib import Path
import os, subprocess, sys, shutil

for tool in ["mongodump","mongorestore"]:
    if not shutil.which(tool):
        raise SystemExit("missing "+tool)
vite = Path("node_modules/vite/bin/vite.js")
if not vite.exists():
    vite = Path("..") / vite
subprocess.run(["node",str(vite),"build"],check=True,stdout=subprocess.PIPE,timeout=60)
env = dict(os.environ,PLANNER_CONTAINER="0",TEST_PYTHON=sys.executable)
subprocess.run(["node","drill.mjs"],env=env,check=True,timeout=1800)
