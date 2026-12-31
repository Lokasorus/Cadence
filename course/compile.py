"""Generate offline C++17 examples and expected traces with g++ and clang-format."""
from pathlib import Path
import subprocess as sp, json, tempfile
base=Path(__file__).resolve().parent
videos=json.loads((base/'videos.json').read_text())
lessons=[]
preamble='''#include <algorithm>
#include <atomic>
#include <functional>
#include <iostream>
#include <map>
#include <numeric>
#include <optional>
#include <set>
#include <string>
#include <variant>
#include <vector>
using namespace std;
void emit(string message){cout << message << "\\n";}
'''
body=preamble
for i,row in enumerate((base/'lld.txt').read_text().splitlines()):
    title,note,q,ok,no,choices,route,code=row.split('~',7)
    example='void demo(int n){'+code+'}'
    body+=f'namespace lesson{i}{{'+example+'}\n'
    formatted=sp.check_output(['clang-format'],input=(preamble+example+'\nint main(){for(int n=1;n<=3;n++) demo(n);}').encode()).decode()
    lessons.append(dict(title=title,note=note,question=q,right=ok,wrong=no,choices=choices.split(','),flow=route.split('>'),code=formatted,video=videos[i] if i<40 else '',results=[]))
body+='int main(){'+''.join('for(int n=1;n<=3;n++){emit("__START__");lesson'+str(i)+'::demo(n);}' for i in range(len(lessons)))+'}'
with tempfile.TemporaryDirectory() as d:
    src=Path(d)/'test.cpp'
    src.write_text(body)
    sp.run(['g++','-std=c++17','-Wall','-Werror',str(src),'-o',d+'/demo'],check=True)
    out=sp.check_output([d+'/demo']).decode().split('__START__\n')[1:]
    assert len(out)==len(lessons)*3
    for i,lines in enumerate(out):
        lessons[i//3]['results'].append(lines.strip().splitlines())
assert len(lessons)==44
for u in lessons: assert len(u['choices'])==len(u['results'])==3 and len(set(map(str,u['results'])))==3,u['title']
(base.parent/'app/src/main/assets/objects.js').write_text('const objectLessons='+json.dumps(lessons,ensure_ascii=False)+';\n')
print(len(lessons),'compiled C++17 programs and',len(out),'distinct example runs')
