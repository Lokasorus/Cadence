{"id": "pattern-interpreter", "p": "lld", "g": "Design patterns", "title": "Interpreter", "level": "Advanced", "tags": ["Evaluate a tiny language for saved study filters", "Design patterns"], "prerequisites": "Trees, recursion and boolean expressions", "related": ["compiler", "pattern-composite"], "sources": {"Interpreter Design Pattern - GeeksforGeeks": "https://www.geeksforgeeks.org/system-design/interpreter-design-pattern/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Evaluate a tiny language for saved study filters

A reader can save filters such as overdue AND (tagged OR starred). The first implementation has a separate method for every combination of flags. A new grouping or negation creates another method. Instead identify a small grammar, represent each expression as an object and evaluate that structure against a task.

Interpreter assigns behavior to grammar elements. A terminal reads one fact from the context. A nonterminal combines the results of child expressions. The same expression tree can run against different tasks. Composite explains the recursive shape. Interpreter explains why each node gives part of a language its meaning.

## Choose the grammar and its limits

For the executable example use prefix tokens. An expression is the word due, star or tag, or the word and or or followed by exactly two expressions. Thus `and due or tag star` means due AND (tag OR star). Prefix notation avoids operator-precedence ambiguity. The parser must consume all tokens and reject an unknown word or missing child. An empty input is also invalid. The program accepts only supplied facts and boolean operations.

```dot
graph [ordering=out]
node [shape=ellipse]
a [label="and"]; "due"; o [label="or"]
a -> "due" [label="left"]
a -> o [label="right"]
o -> {"tag" "star"}
```

## Worked example

Task A is overdue, untagged and starred. Its left branch succeeds and the right branch succeeds through star. Task B is tagged but not overdue. The root rejects it without evaluating the right subtree. The parser still has to validate that entire subtree before evaluation. A malformed unused branch is a syntax error, even when the expression could short-circuit.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <sstream>
#include <iostream>
#include <stdexcept>
#include <memory>
#include <cassert>
#include <string>
using namespace std;
struct Task { bool due,tag,star; };
struct Expr {
    string op;
    unique_ptr<Expr> left,right;
    bool eval(const Task& t) const {
        if(op=="due") return t.due;
        if(op=="tag") return t.tag;
        if(op=="star") return t.star;
        if(op=="and") return left->eval(t) && right->eval(t);
        if(op=="or") return left->eval(t) || right->eval(t);
        throw logic_error("bad tree");
    }
};
unique_ptr<Expr> parse(istream& in,int depth=0){
    auto node=make_unique<Expr>();
    if(depth>32 || !(in>>node->op)) throw invalid_argument("syntax");
    string op=node->op;
    if(op=="and" || op=="or"){
        node->left=parse(in,depth+1);
        node->right=parse(in,depth+1);
    } else if(op!="due" && op!="tag" && op!="star") throw invalid_argument("syntax");
    return node;
}
unique_ptr<Expr> compileFilter(const string& text){
    if(text.size()>256) throw invalid_argument("size");
    istringstream in(text);
    auto root=parse(in);
    string extra;
    if(in>>extra) throw invalid_argument("syntax");
    return root;
}
int main(){
    auto rule=compileFilter("and due or tag star");
    cout << boolalpha << rule->eval({true,false,true}) << " "
         << rule->eval({false,true,false}) << "\n";
    for(auto s:{"and due","star due","mystery"}){
        try { compileFilter(s); assert(false); }
        catch(const invalid_argument& e){ cout << e.what() << "\n"; }
    }
}
```

### Java equivalent

Save as `Plan.java` with JDK 17. Run `javac Plan.java` and `java -ea Plan`. Both programs produce the output below.

```java
import java.util.*;
public class Plan {
    record Task(boolean due,boolean tag,boolean star){}
    interface Expr { boolean eval(Task t); }
    static Expr parse(Deque<String> q,int depth){
        if(depth>32 || q.isEmpty()) throw new IllegalArgumentException("syntax");
        String op=q.removeFirst();
        return switch(op){
            case "due" -> Task::due;
            case "tag" -> Task::tag;
            case "star" -> Task::star;
            case "and","or" -> {
                Expr a=parse(q,depth+1), b=parse(q,depth+1);
                if(op.equals("and")) yield t->a.eval(t) && b.eval(t);
                yield t->a.eval(t) || b.eval(t);
            }
            default -> throw new IllegalArgumentException("syntax");
        };
    }
    static Expr compileFilter(String s){
        if(s.length()>256) throw new IllegalArgumentException("size");
        var q=new ArrayDeque<>(Arrays.asList(s.trim().split("\\s+")));
        Expr root=parse(q,0);
        if(!q.isEmpty()) throw new IllegalArgumentException("syntax");
        return root;
    }
    public static void main(String[] args){
        Expr r=compileFilter("and due or tag star");
        System.out.println(r.eval(new Task(true,false,true))+" "+r.eval(new Task(false,true,false)));
        for(String s:new String[]{"and due","star due","mystery"}){
            try { compileFilter(s); throw new AssertionError(); }
            catch(IllegalArgumentException e){ System.out.println(e.getMessage()); }
        }
    }
}
```

```text
true false
syntax
syntax
syntax
```

## Reading the result

Both versions parse the left expression before the right. C++ uses an explicit tree. Java composes closures implementing the same evaluation contract. Only trees produced by the parser should reach the evaluator. The exercise uses short ASCII input and caps input length and nesting separately. The syntax tests cover a missing operand, a trailing operand and an unknown terminal.

For n tokens the parser creates O(n) nodes. A worst-case evaluation visits all nodes, with O(height) recursion depth. Compile a saved filter once and supply a fresh task context for each evaluation. Keep the tree immutable when sharing it. For an evolving language with source locations, diagnostics and type checking, a dedicated parser and a separate validation pass scale better.

## Interview questions

### Why parse an expression before applying it to every task?

Repeated parsing wastes time and can make syntax errors appear only halfway through a search. Validate once and reuse a consistent representation.

### How would you add unary negation?

Add a not production consuming exactly one expression, evaluate its logical complement and test nested negation, a missing operand and trailing tokens.

### What makes an interpreter a poor choice?

A large grammar with complicated precedence, error recovery and strong performance requirements may need specialized parsing tools or a compiled representation. The object-per-rule approach can become hard to optimize and maintain.

## Revision

Write the grammar first. Keep parsing, validation and evaluation distinct. Consume the complete input, bound recursion and test invalid expressions alongside valid ones.
