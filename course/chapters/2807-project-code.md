{"id": "project-code", "p": "ai", "g": "Generative AI", "title": "Coding assistant", "level": "Intermediate", "tags": ["Build a source-aware assistant for documenting functions", "Projects"], "prerequisites": "Python functions, parsing and structured generation", "related": ["llm-structured", "prompt-context", "ai-guardrails"], "sources": {"Python · Abstract syntax trees": "https://docs.python.org/3/library/ast.html", "Python · Tokenizer for source code": "https://docs.python.org/3/library/tokenize.html", "Python · Unit testing": "https://docs.python.org/3/library/unittest.html"}, "date": "2027-01-01", "module": "Projects"}

## Build a source-aware assistant for documenting functions

A developer asks for help documenting a function that calculates the mean of a list. A model reads the name and writes “returns zero on empty input”. The code actually raises an exception. A better assistant starts by locating the exact definition, extracting verifiable facts and showing where interpretation is still required.

Python's abstract syntax tree represents constructs such as function definitions, arguments, returns and explicit raises. It removes many surface differences in spacing. Parsing a module lets the assistant collect facts without importing the module or invoking its functions. A parser cannot prove the behavior of an arbitrary program. A called function may raise additional errors, and a dead branch may contain a raise that never occurs.

## Build a small source contract

Limit this project to top-level functions. Record the definition line, parameter names, explicit exception constructors and count of return statements. The visitor should skip nested functions. Their returns belong to another scope. Avoid walking into classes as well. Keep a distinction between facts such as “a raise appears on line four” and a claim like “invalid input always raises”.

A generator can propose concise documentation from this record and a selected source excerpt. Before publication verify that every cited line belongs to the right definition and that the proposal refers only to known parameters. The program below renders a deterministic first draft directly from the extracted facts. No submitted code runs.

```dot
"Selected source" -> "Parse module"
"Parse module" -> "Find definition"
"Find definition" -> "Visit one scope"
"Visit one scope" -> "Evidence record"
"Evidence record" -> "Documentation draft"
"Documentation draft" -> "Developer review"
```

## Worked example

The outer function has a nested helper and a keyword-only option. Find the input names in calling order and locate the two explicit return statements in the outer scope. The helper contains its own raise and return. Neither should appear in the outer function's summary. A second request asks for a missing symbol.

## Implementation

Save as `project-code.py` and run `python project-code.py` with Python 3.11 or newer.

```python
import ast

source = """def average(values, *, strict=True):
    def adjust(x):
        if x is None:
            raise TypeError("missing")
        return x
    if not values:
        if strict:
            raise ValueError("empty")
        return None
    return sum(map(adjust, values)) / len(values)
"""

class Facts(ast.NodeVisitor):
    def __init__(self):
        self.exits = []
        self.raises = []

    def visit_Return(self, node):
        self.exits.append(node.lineno)

    def visit_Raise(self, node):
        value = node.exc
        if isinstance(value, ast.Call):
            value = value.func
        label = ast.unparse(value) if value is not None else "re-raise"
        self.raises.append((node.lineno, label))

    def visit_FunctionDef(self, node):
        pass

    visit_AsyncFunctionDef = visit_FunctionDef
    visit_ClassDef = visit_FunctionDef

def inspect(text, name):
    kinds = (ast.FunctionDef, ast.AsyncFunctionDef)
    matches = [x for x in ast.parse(text).body
               if isinstance(x, kinds) and x.name == name]
    if len(matches) != 1:
        raise LookupError("select a unique top-level definition")
    fn = matches[0]
    a = fn.args
    args = a.posonlyargs + a.args + [a.vararg] + a.kwonlyargs + [a.kwarg]
    visitor = Facts()
    for statement in fn.body:
        visitor.visit(statement)
    return fn.lineno, [x.arg for x in args if x], visitor

def draft(text, name):
    line, params, facts = inspect(text, name)
    result = [f"{name} at line {line}", "Parameters " + ", ".join(params)]
    for at, kind in facts.raises:
        result.append(f"Explicit raise of {kind} at line {at}")
    result.append("Return lines " + ", ".join(map(str, facts.exits)))
    return "\n".join(result)

doc = draft(source, "average")
print(doc)
assert "TypeError" not in doc and "ValueError" in doc
assert inspect(source, "average")[2].exits == [9, 10]
try:
    draft(source, "adjust")
except LookupError as error:
    print(error)
```

```text
average at line 1
Parameters values, strict
Explicit raise of ValueError at line 8
Return lines 9, 10
select a unique top-level definition
```

## Reading the result

The visitor starts on the statements of `average`. Visiting the helper definition ends at the empty handler, whereas visiting the outer conditional uses the ordinary recursive traversal. This is why the draft includes line eight and excludes line four. An actual call can still propagate TypeError through the helper. The draft only reports what the visitor established.

## Improve the developer experience

Offer a side-by-side diff and ask the developer to review any inferred preconditions. For instance, the division by the length assumes a sized input. An annotation alone cannot guarantee that every caller supplies a valid object. A test for an empty collection and another for a nonnumeric item would help verify the intended contract.

Cache the analysis by file revision and qualified symbol. Refuse to apply an old draft after the source changes. Use a tokenizer when the requested evidence includes comments, which ordinary AST nodes omit. For large inputs set file-size and parsing resource limits, and keep unrelated project files outside the model request.

## Interview questions

### Why skip a nested function even when the outer function calls it?

Lexical ownership and call behavior are different questions. Analyze the helper separately and show a call relationship if the user needs it.

### Could the assistant promise every path returns a value?

Counting return nodes is insufficient. A branch may fall through, an exception may interrupt execution or a loop may never finish.

### How do you evaluate a generated docstring?

Check named parameters, cited statements and claims about edge cases against reviewed tests. Record unsupported claims separately from missing information.

## Revision

Use syntax to locate verifiable evidence. Respect scope, mark inferences and keep suggested changes reviewable against a specific source revision.
