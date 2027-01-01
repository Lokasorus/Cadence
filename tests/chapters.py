"""Run the trusted course examples on a development machine."""
import os, re, sqlite3, subprocess, sys, tempfile, argparse, json
from pathlib import Path

def runtime(src):
    env = os.environ.copy()
    env.update(OPENAI_AGENTS_DISABLE_TRACING="1", LANGSMITH_TRACING="false",
               CREWAI_DISABLE_TELEMETRY="true", CREWAI_TRACING_ENABLED="false",
               RAGAS_DO_NOT_TRACK="true", HF_HUB_OFFLINE="1", ANONYMIZED_TELEMETRY="False")
    for line in src.splitlines()[:3]:
        if not line.startswith("# environment "):
            continue
        group = line.removeprefix("# environment ").strip()
        if group not in {"agents", "adk", "crew", "mcp"}:
            raise ValueError(f"Unknown environment {group}")
        folder = Path(".study-envs") / group
        default = folder / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
        python = Path(env.get("CADENCE_PYTHON_" + group.upper(), default)).absolute()
        if not python.is_file():
            raise RuntimeError(f"Missing {python}. Run python course/setup_runtimes.py")
        env.pop("PYTHONPATH", None)
        return str(python), env
    return sys.executable, env

def run(*args):
    return subprocess.check_output(args, text=True, timeout=60).strip()

parser = argparse.ArgumentParser()
parser.add_argument("--match", default="*.md", help="Chapter filename pattern")
files = sorted(Path('course/chapters').glob(parser.parse_args().match))
if not files:
    raise SystemExit("No matching chapters")
for file in files:
    content = file.read_text(encoding="utf8")
    blocks = re.findall(r"^```(\w+)\n(.*?)^```",content,re.S|re.M)
    expected = [s.strip() for lang,s in blocks if lang=="text"][-1]
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
        meta = json.loads(content.splitlines()[0])
        if meta.get("project"):
            from projects import exercise
            assert content.count("\n@@project\n") == 1
            out = exercise(root, meta["id"])
            assert out == expected, (file, out, expected)
            print(file.name, "project passed")
            continue
        for language,src in blocks:
            if language in ('text','math','dot') or src.startswith('// Fragment'): continue
            if language=='sql' and src.startswith('-- PostgreSQL'):
                out=subprocess.check_output(
                    ['node','course/check-postgres.cjs'],input=src,text=True,timeout=60
                ).strip()
            elif language=='sql':
                db=sqlite3.connect(':memory:')
                setup,query=src.strip().rsplit(';\n',1)
                db.executescript(setup)
                out='\n'.join('|'.join(map(str,row)) for row in db.execute(query))
                db.close()
            elif language=='python':
                path=root/'lesson.py'
                path.write_text(src, encoding="utf8")
                python, env = runtime(src)
                out=subprocess.check_output([python, str(path)], cwd=root, env=env,
                                            text=True, timeout=60).strip()
            elif language=='html':
                from browser_examples import render
                out = render(root, src, json.loads(content.splitlines()[0])["id"])
            elif language in ("javascript", "typescript"):
                path = root / ("lesson.mts" if language == "typescript" else "lesson.mjs")
                path.write_text(src, encoding="utf8")
                if language == "typescript":
                    run("node", "course/node_modules/typescript/bin/tsc", "--strict",
                        "--noUncheckedIndexedAccess", "--exactOptionalPropertyTypes",
                        "--noEmit", "--target", "es2023", "--module", "nodenext", str(path))
                out = subprocess.check_output(["node",str(path)], cwd=root, text=True, timeout=60).strip()
            elif language=='cpp':
                (root/'example.cpp').write_text(src, encoding="utf8")
                run('g++','-std=c++17',str(root/'example.cpp'),'-o',str(root/'example.exe'))
                out=run(str(root/'example.exe'))
            elif language=='java':
                (root/'Plan.java').write_text(src, encoding='utf8')
                run('javac',str(root/'Plan.java'))
                out=run('java','-ea','-cp',folder,'Plan')
            else:
                raise ValueError(language)
            assert out==expected,(file,out,expected)
            print(file.name,language,'passed')
