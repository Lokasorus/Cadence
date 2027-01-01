{"id": "capstone-review", "p": "ai", "g": "Agentic AI", "title": "Code review", "level": "Advanced", "tags": ["Review a code change using syntax evidence and scoped findings", "Projects"], "prerequisites": "Python syntax trees and change attribution", "related": ["project-code", "multi-workers", "agentprod-tool-eval"], "sources": {"Python · Abstract syntax trees": "https://docs.python.org/3/library/ast.html", "GitHub Docs · Pull request reviews": "https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/reviewing-changes-in-pull-requests/about-pull-request-reviews", "Anthropic · Demystifying evals for AI agents": "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents"}, "date": "2027-01-01", "module": "Projects"}

## Review a code change using syntax evidence and scoped findings

A developer changes a helper to accumulate labels across calls. A list literal in a default parameter can unexpectedly share state between calls. A reviewer should identify the parameter, give a precise location and propose a test. Reporting every issue in an old file would obscure what the current change introduced.

Build a small review agent with three roles. A parser reads two trusted-size source snapshots without importing or executing them. A specialist identifies direct mutable literal defaults. A coordinator subtracts existing findings and writes draft comments on newly introduced ones. The rules are deliberately narrow so every finding is explainable.

## Compare a semantic identity

A line number changes when a header is added. Use a qualified function path, parameter and rule as the identity of a finding. Keep a line number as location metadata for the new revision. Compare counts as well as membership when repeated definitions may exist.

Python aligns positional defaults to the last positional parameters. Positional-only parameters participate in that alignment. Keyword-only defaults have their own parallel list and can contain a marker for a required parameter. A reviewer that zips positional parameters from the start can assign the problem to the wrong name.

```dot
"base source" -> "AST findings"
"revised source" -> "AST findings"
"AST findings" -> "match function and parameter"
"match function and parameter" -> "new findings"
"new findings" -> "draft review with line"
```

## Worked example

A pre-existing default remains in the revised file but moves downward. A helper gains a list default and a keyword-only dictionary default. The analyzer should draft exactly two new findings and decline invalid Python with a parse error.

## Implementation

Save as `capstone-review.py` and run `python capstone-review.py` with Python 3.11 or newer.

```python
import ast
from collections import Counter

class Review(ast.NodeVisitor):
    def __init__(self):
        self.path, self.items = [], []

    def visit_ClassDef(self, node):
        self.path.append(node.name)
        self.generic_visit(node)
        self.path.pop()

    def visit_FunctionDef(self, node):
        self.path.append(node.name)
        args = node.args
        ordered = args.posonlyargs + args.args
        pairs = list(zip(ordered[len(ordered)-len(args.defaults):], args.defaults))
        pairs.extend(zip(args.kwonlyargs, args.kw_defaults))
        for arg, value in pairs:
            if isinstance(value, (ast.Dict, ast.List, ast.Set)):
                key = (".".join(self.path), arg.arg, "mutable literal")
                self.items.append((key, value.lineno))
        self.generic_visit(node)
        self.path.pop()

    visit_AsyncFunctionDef = visit_FunctionDef

def scan(source):
    visitor = Review()
    visitor.visit(ast.parse(source))
    return visitor.items

def introduced(before, after):
    old = Counter(key for key,line in scan(before))
    for key, line in scan(after):
        if old[key]:
            old[key] -= 1
        else:
            yield line, key

base = "def old(cache={}): pass\ndef tag(name): pass\n"
head = """
def old(cache={}): pass
def tag(name, labels=[], *, options={}):
    labels.append(name)
    return labels
"""
new = list(introduced(base, head))
assert [key[1] for line,key in new] == ["labels","options"]
assert not list(introduced(head, head))
for line, (fn,arg,rule) in new:
    print(line, fn, arg, rule, "Check two independent calls.")
try:
    scan("def incomplete(")
except SyntaxError:
    print("review blocked by syntax")
```

```text
3 tag labels mutable literal Check two independent calls.
3 tag options mutable literal Check two independent calls.
review blocked by syntax
```

## Reading the result

The original cache parameter is matched even after the line moves. The positional default maps to labels and the keyword-only default maps to options. Python evaluates defaults when defining the function. If a fresh collection is intended, use a sentinel such as None and construct the collection inside the call. A regression test should call the helper twice without supplying the optional argument and compare the second result with a fresh call.

The analyzer detects literal containers. It misses factory calls, aliases and mutable objects nested inside tuples. It also cannot infer whether sharing was intentional. Keep comments as review suggestions with evidence and allow a developer to explain exceptions.

Parsing and traversal are approximately linear in source size for ordinary inputs. Limit file size and parsing resources, pin the reviewed revision and refresh comments when it changes. This project does not post comments or execute repository code.

## Interview questions

### Why compare both versions?

A change-focused review should distinguish newly introduced behavior from existing maintenance work. Line shifts alone should not generate new comments.

### What if the helper is renamed?

The identity changes, which may create a new finding for an existing issue. A diff-aware mapping can correlate moved definitions.

### Why mention a test alongside the finding?

The test connects the syntax observation to externally visible behavior and lets the developer check whether that behavior was intended.

## Revision

Ground comments in source locations, match findings across revisions and state the exact limitations of the analysis.
