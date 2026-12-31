{"id": "compiler", "p": "book", "g": "Computer architecture", "title": "Compiler fundamentals", "level": "Intermediate", "tags": ["Translating an expression into stack instructions", "Computer architecture"], "prerequisites": "Expression precedence, trees and stacks", "related": ["cycle", "languages"], "sources": {"Introduction of Compiler Design - GeeksforGeeks": "https://www.geeksforgeeks.org/compiler-design/introduction-of-compiler-design/", "ast — Abstract syntax trees — Python 3.15.3 documentation": "https://docs.python.org/3/library/ast.html"}, "date": "2026-12-31"}

## Translating an expression into stack instructions

Why does 2 + 3 × 4 yield 14? The character sequence contains no execution order by itself. A lexer recognizes tokens such as integer literals and operators. A parser applies the grammar and builds a tree where multiplication sits below addition. Semantic analysis checks that names, operations and types make sense.

A compiler can lower that tree to an intermediate representation, optimize it and then generate instructions for a target. The target might be a processor, a virtual machine or another language. A stack machine is convenient for a small example because operators implicitly take their operands from the top of a stack.

Generate code in postorder. Emit the left subtree first, then the right subtree and finally the operation. Each expression leaves exactly one result. This invariant lets a parent operation consume two child results without knowing how either child computed its answer.

```dot
"Add" -> "Literal 2" [label="left"]
"Add" -> "Multiply" [label="right"]
"Multiply" -> {"Literal 3" "Literal 4"}
"Multiply" -> "MUL · leaves 12" [style=dashed]
"MUL · leaves 12" -> "ADD · leaves 14"
```

## Worked example

Push 2, then 3, then 4. The stack peaks at three elements. MUL pops 4 and 3 and pushes 12. ADD combines 12 and 2. Changing the expression to (2 + 3) × 4 moves ADD ahead of the final push, reduces the peak to two and produces 20.

## Implementation

Save as `compiler.py` and run `python compiler.py` with Python 3.11 or newer.

```python
import ast

def emit(node):
    if isinstance(node, ast.Constant) and type(node.value) is int:
        yield "PUSH", node.value
    elif isinstance(node, ast.BinOp) and type(node.op) in (ast.Add, ast.Mult):
        yield from emit(node.left)
        yield from emit(node.right)
        yield ("ADD" if isinstance(node.op, ast.Add) else "MUL"), None
    else:
        raise ValueError("outside grammar")

def run(source):
    stack, peak = [], 0
    for op, arg in emit(ast.parse(source, mode="eval").body):
        if op == "PUSH":
            stack.append(arg)
        else:
            right, left = stack.pop(), stack.pop()
            stack.append(left + right if op == "ADD" else left * right)
        print(op, stack)
        peak = max(peak, len(stack))
    assert len(stack) == 1
    return stack.pop(), peak

assert run("2+3*4") == (14,3)
assert run("(2+3)*4") == (20,2)
```

```text
PUSH [2]
PUSH [2, 3]
PUSH [2, 3, 4]
MUL [2, 12]
ADD [14]
PUSH [2]
PUSH [2, 3]
ADD [5]
PUSH [5, 4]
MUL [20]
```

## Reading the result

Python supplies the parser. The emitter accepts just integer literals, addition and multiplication. The interpreter executes one instruction per node of this restricted expression tree. Recursion and operand storage depend on tree height. Deep nested generator forwarding and printing every stack snapshot can add extra cost. Arithmetic on very large integers is also variable. Use small trusted exercises here.

## Interview questions

### Why pop the right operand first?

Left code emitted its result first, so the right result is on top. Reversing them would break subtraction and division.

### What would constant folding do here?

Evaluate the complete literal expression at compile time and replace the emitted sequence with a single push if target arithmetic semantics permit it.

### How does a type error differ from a parse error?

An incomplete expression can violate grammar. A grammatically valid operation on incompatible operands may be rejected later during semantic checking or execution.

## Revision

Trace tokens into a tree, lower children before parents and verify that every expression leaves exactly one value.
