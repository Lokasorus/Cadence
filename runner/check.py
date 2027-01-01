"""Run inside the companion folder. No submission runs on the host."""
from judge import grade
def test(task,lang,files,expected=1):
    reply=grade(dict(id=task,lang=lang,files=files,version=1,mode="checks"))
    print(task,lang,reply,flush=True)
    assert reply["grade"]==expected
test("code","python",{"main.py":"""n=int(input())
s=set()
for x in map(int,input().split()):
 if x in s: print(x);break
 s.add(x)
else:print('null')"""})
test("window","cpp",{"main.cpp":"""#include <iostream>
#include <vector>
#include <algorithm>
using namespace std;
int main(){int n,k;cin>>n>>k;vector<long long> a(n);long long total=0,best=0;
for(int i=0;i<n;i++){cin>>a[i];total+=a[i];if(i>=k)total-=a[i-k];if(i==k-1||i>=k&&total>best)best=total;}cout<<best;}"""})
test("period","java",{"Main.java":"""import java.util.Scanner;
class Main{public static void main(String[] args){
Scanner s=new Scanner(System.in);long a=s.nextLong(),b=s.nextLong(),x=a,y=b;
while(y!=0){long r=x%y;x=y;y=r;}System.out.println(a/x*b);}}"""})
files={"main.py":"from pipeline import count\nprint(count([input().split() for _ in range(int(input()))]))","pipeline.py":"def count(rows):return 0","check.py":"# removed"}
test("pipeline","python",files,0.4)
files["pipeline.py"]="def count(rows):return len({k for k,v in rows if v=='train'} & {k for k,v in rows if v=='test'})"
test("pipeline","python",files)
print("All guest checks passed")
