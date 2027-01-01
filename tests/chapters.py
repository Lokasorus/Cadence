"""Run the trusted course examples on a development machine."""
import re, sqlite3, subprocess, sys, tempfile
from pathlib import Path

def run(*args):
    return subprocess.check_output(args, text=True, timeout=60).strip()

for file in sorted(Path('course/chapters').glob('*.md')):
    content = file.read_text(encoding="utf8")
    blocks = re.findall(r"^```(\w+)\n(.*?)^```",content,re.S|re.M)
    expected = [s.strip() for lang,s in blocks if lang=="text"][-1]
    with tempfile.TemporaryDirectory() as folder:
        root = Path(folder)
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
                out=subprocess.check_output([sys.executable, str(path)], cwd=root,
                                            text=True, timeout=60).strip()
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
