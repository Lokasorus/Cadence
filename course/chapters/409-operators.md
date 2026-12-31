{"id": "operators", "p": "book", "g": "OOP", "title": "Operators and overrides", "level": "Intermediate", "tags": ["Designing an ordering that a container can trust", "OOP"], "prerequisites": "Overloads, virtual methods and comparisons", "related": ["polymorphism", "friends-statics"], "sources": {"Operator Overloading in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/operator-overloading-cpp/", "Function Overriding in C++ - GeeksforGeeks": "https://www.geeksforgeeks.org/cpp/function-overriding-in-cpp/", "C++ Core Guidelines": "https://isocpp.github.io/CppCoreGuidelines/CppCoreGuidelines"}, "date": "2026-12-31"}

## Designing an ordering that a container can trust

A leaderboard needs a deterministic order for players with tied scores. Operator overloading gives existing operator syntax a meaning for a user-defined type. Overriding implements a base virtual operation in a derived class. They answer different questions. An overloaded less-than operator can be a free function with no inheritance at all.

An ordered set uses its comparator to decide whether two keys are equivalent. If neither key compares before the other, the set treats them as equivalent even when their IDs differ. Ordering only by points would therefore erase a tied player. Define a strict weak ordering that compares descending score first and ascending ID second.

A valid strict order never puts a value before itself. A comparator based on greater-than-or-equal fails this property when scores tie. Avoid arithmetic subtraction as a comparison trick because extreme integer differences can overflow.

```dot
"Compare entries" -> "Scores different?"
"Scores different?" -> "Higher score first" [label="yes"]
"Scores different?" -> "Lower player ID first" [label="no"]
"Lower player ID first" -> "Both equal · equivalent key" [label="tie"]
```

## Worked example

Insert player 7 with 90 points and player 3 with 90. Both remain and player 3 appears first. Player 5 with 95 goes before both. Reinserting the same pair for player 3 does not change the size. A second score for player 3 would be a distinct pair, so this design stores ranked entries rather than a unique current record per player.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <cassert>
#include <iostream>
#include <set>
struct Entry {
    int points, id;
    friend bool operator<(const Entry& a, const Entry& b) {
        if (a.points != b.points) return a.points > b.points;
        return a.id < b.id;
    }
};
int main() {
    std::set<Entry> board{{90,7},{90,3},{95,5},{90,3}};
    assert(board.size() == 3);
    for (const auto& x : board) {
        assert(!(x < x));
        std::cout << x.id << " " << x.points << "\n";
    }
    assert(board.begin()->id == 5);
}
```

```text
5 95
3 90
7 90
```

## Reading the result

Each comparison uses constant work and each insertion needs logarithmic comparisons. Building n distinct entries takes O(n log n) time and O(n) space. A vector sorted once can be preferable for a static report. A named comparator is clearer if different screens need conflicting ranking orders and the type has no natural default.

## Interview questions

### Can overloading change precedence?

No. The language still parses operators with their existing precedence and arity.

### When is override useful here?

A separate virtual ranking policy could override an operation defined by a base class. The friend operator itself is a free function and cannot override a member.

### How should a score update be implemented?

Keep an ID index to locate the previous pair, erase that key and insert its replacement consistently. Mutating an ordering field in place would invalidate the tree ordering.

## Revision

Decide what equivalent keys mean before writing the comparator. Test ties, duplicate pairs, self-comparison and order across three distinct records.
