{"id": "mc-files", "p": "lld", "g": "Machine coding", "title": "File system", "level": "Intermediate", "tags": ["Resolve paths through a tree with one owner per name", "Machine coding"], "prerequisites": "Composite objects, maps and path components", "related": ["pattern-composite", "pattern-visitor"], "sources": {"LLD repository · lecture 19": "https://github.com/adityatandon15/Low-Level-Design-Course/tree/e9128270e1669ca45f4fe1c3b73fe46db92110fb/Lecture%2019", "Coder Army · 19 · Composite": "https://www.youtube.com/watch?v=xaaiMGmyDJk", "Path (Java SE 17 & JDK 17)": "https://docs.oracle.com/en/java/javase/17/docs/api/java.base/java/nio/file/Path.html", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Resolve paths through a tree with one owner per name

An editor needs an in-memory workspace for scratch files. It must create a directory, write or replace a file, read it and list a directory in name order. A dictionary from full paths to strings looks sufficient until somebody writes a file at /notes and another at /notes/today. The first entry would have to hold bytes and behave like a directory simultaneously. Empty folders and immediate-child listings also become awkward.

A directory maps each local name to exactly one child. A file owns its contents. The root is always a directory. The parent owns insertion and the resolver owns traversal. Here one tagged node stores both fields for brevity. Only directories use children and only files use data. Separate File and Directory classes are worthwhile if permissions or storage strategies diverge.

## Define the path language first

Accept absolute paths composed of nonempty names. Reject trailing separators except for root, repeated separators, dot and parent components. Require the parent to exist. An empty string is valid file content, so it cannot indicate a missing path. Report invalid operations by exception. No links, mounts or host filesystem operations are supported. This grammar is a teaching choice for a virtual namespace. Host paths require platform-aware handling.

A mutation resolves all ancestors and checks the final component before modifying the tree. Automatically creating ancestors during lookup would make even a failed read change the namespace.

```dot
"Root /" -> "notes (directory)"
"Root /" -> "todo (file)"
"notes (directory)" -> {"a (file)" "b (file)"}
"a (file)" -> "updated bytes"
```

## Worked example

Create /notes, write b and then a, replace a and list the directory. Sorted lookup produces a then b even though insertion happened in reverse order. Attempt to create /notes/a/x. Resolution reaches a file when a directory is needed. Catch the error and read a again to verify that the failed write left its contents intact.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <map>
#include <vector>
#include <stdexcept>
#include <cassert>
using namespace std;
class Files {
    struct Node {
        bool dir;
        string data;
        map<string,Node> children;
        explicit Node(bool d):dir(d){}
    } root{true};
    vector<string> parts(string p){
        if(p.empty() || p[0]!='/') throw invalid_argument("path");
        vector<string> v;
        if(p=="/") return v;
        size_t i=1;
        while(true){
            size_t j=p.find('/',i);
            string s=p.substr(i,j-i);
            if(s.empty() || s=="." || s=="..") throw invalid_argument("name");
            v.push_back(s);
            if(j==string::npos) return v;
            i=j+1;
        }
    }
    Node& find(const vector<string>& v){
        Node* n=&root;
        for(auto& s:v){
            if(!n->dir || !n->children.count(s)) throw invalid_argument("lookup");
            n=&n->children.at(s);
        }
        return *n;
    }
public:
    void put(string path,bool dir,string data=""){
        auto v=parts(path);
        if(v.empty() || (dir && !data.empty())) throw invalid_argument("target");
        string name=v.back();
        v.pop_back();
        Node& parent=find(v);
        if(!parent.dir) throw invalid_argument("parent");
        auto& m=parent.children;
        if(m.count(name) && (dir || m.at(name).dir)) throw invalid_argument("type");
        Node f(dir);
        f.data=data;
        m.erase(name);
        m.emplace(name,move(f));
    }
    string read(string p){
        Node& n=find(parts(p));
        if(n.dir) throw invalid_argument("directory");
        return n.data;
    }
    void list(string p){
        Node& n=find(parts(p));
        if(!n.dir) throw invalid_argument("file");
        for(auto& e:n.children) cout<<e.first<<"\n";
    }
};
int main(){
    Files fs;
    fs.put("/notes",true);
    fs.put("/notes/b",false,"");
    fs.put("/notes/a",false,"draft");
    fs.put("/notes/a",false,"updated");
    fs.list("/notes");
    try {fs.put("/notes/a/x",false); assert(false);}
    catch(const invalid_argument&){cout<<"blocked\n";}
    cout<<fs.read("/notes/a")<<"\n";
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    static class Node {
        final boolean dir;
        final String data;
        TreeMap<String,Node> children=new TreeMap<>();
        Node(boolean d,String s){dir=d; data=s;}
    }
    Node root=new Node(true,"");
    List<String> parts(String p){
        if(!p.startsWith("/")) throw new IllegalArgumentException();
        if(p.equals("/")) return new ArrayList<>();
        var names=new ArrayList<>(List.of(p.substring(1).split("/",-1)));
        for(String s:names)
            if(s.isEmpty() || s.equals(".") || s.equals(".."))
                throw new IllegalArgumentException();
        return names;
    }
    Node find(List<String> names){
        Node n=root;
        for(String s:names){
            if(!n.dir || !n.children.containsKey(s)) throw new IllegalArgumentException();
            n=n.children.get(s);
        }
        return n;
    }
    void put(String path,boolean dir,String data){
        var v=parts(path);
        if(v.isEmpty() || (dir && !data.isEmpty())) throw new IllegalArgumentException();
        String name=v.remove(v.size()-1);
        var parent=find(v);
        var old=parent.children.get(name);
        if(!parent.dir || (old!=null && (dir || old.dir))) throw new IllegalArgumentException();
        parent.children.put(name,new Node(dir,data));
    }
    String read(String p){
        var n=find(parts(p));
        if(n.dir) throw new IllegalArgumentException();
        return n.data;
    }
    void list(String p){
        var n=find(parts(p));
        if(!n.dir) throw new IllegalArgumentException();
        n.children.keySet().forEach(System.out::println);
    }
    public static void main(String[] args){
        var fs=new Plan();
        fs.put("/notes",true,"");
        fs.put("/notes/b",false,"");
        fs.put("/notes/a",false,"draft");
        fs.put("/notes/a",false,"updated");
        fs.list("/notes");
        try {fs.put("/notes/a/x",false,""); throw new AssertionError();}
        catch(IllegalArgumentException e){System.out.println("blocked");}
        System.out.println(fs.read("/notes/a"));
    }
}
```

```text
a
b
blocked
updated
```

## Reading the result

The list emits two names because replacing a file reuses the same child slot. The blocked operation demonstrates that namespace validation precedes mutation. The C++ erase followed by insertion assumes successful allocation. To tolerate allocation failure during replacement, prepare a new value first and swap its contents into the existing file.

With h components, at most b children per directory and bounded names, traversal costs O(h log(b+1)) plus parsing. A listing adds linear work in the returned names. Account separately for bytes copied on reads and writes. Memory includes every node, name and stored byte. A hash map speeds average lookup but shifts sorting cost to listing. Under concurrency hold a tree lock across resolution and mutation, or validate parent versions before committing.

## Interview questions

### Why reject a duplicate directory creation?

This API promises creation of a fresh entry. An ensure-directory operation can be idempotent if the existing node is a directory and must still reject files.

### How would you implement moving a subtree?

Resolve both parents, reject a destination beneath the source and validate name conflicts before detaching anything. Transfer the child once under the same lock. Stable node identities help keep open handles valid.

### What breaks when symbolic links are introduced?

Traversal can revisit nodes or escape a permitted subtree. Define relative targets against the link parent, bound expansions and verify authorization during resolution. Checking a raw string prefix cannot enforce that boundary.

## Revision

Resolve names from root, enforce file and directory contracts at every step and test that a rejected mutation preserves existing content.
