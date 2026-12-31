{"id": "separate-concerns", "p": "lld", "g": "Principles", "title": "Separation of concerns", "level": "Intermediate", "tags": ["Keep parsing errors separate from grading policy", "Principles"], "prerequisites": "Typed values and pure functions", "related": ["srp", "engineering"], "sources": {"Architectural principles - .NET | Microsoft Learn": "https://learn.microsoft.com/en-us/dotnet/architecture/modern-web-apps-azure/architectural-principles", "Introduction to Software Engineering - GeeksforGeeks": "https://www.geeksforgeeks.org/software-engineering/software-engineering-introduction-to-software-engineering/"}, "date": "2026-12-31"}

## Keep parsing errors separate from grading policy

A score import reads lines such as Mira,82 and displays a pass or fail result. The first version parses a number inside a print statement. A malformed row becomes zero and a student with unreadable data receives a failing grade. The problem is a missing boundary between input validity and academic policy.

Separate the concerns into parsing, domain evaluation and display. The parser owns the input grammar. The policy receives a validated score with a numerical meaning. The renderer translates a decision into a human-facing label. Invalid input has a separate reporting path that never invokes grading.

Specify the grammar before implementing it. For this exercise one line contains a nonempty name without commas, a single comma and one to three decimal digits from zero through one hundred. It is a deliberately narrow record format. A full CSV importer needs a parser with quoting, escaping and encoding rules.

```dot
"Input line" -> "Parse and validate"
"Parse and validate" -> "Row error" [label="invalid"]
"Parse and validate" -> "Grade score" [label="valid"]
"Grade score" -> "Render result"
```

## Worked example

Mira,82 produces a pass. Bo,49 is a valid record and fails the academic threshold of 50. Kai,5x is rejected by the parser. A permissive conversion that stops after 5 would create a different and misleading result. The valid boundary case Ana,50 must pass.

## Implementation

Save as `main.cpp`. Build with `g++ -std=c++17 main.cpp -o demo` and run `./demo` (Windows PowerShell uses `.\demo.exe`).

```cpp
#include <iostream>
#include <string>
#include <stdexcept>
#include <cassert>
struct Row { std::string name; int score; };
Row parse(const std::string& line) {
    auto pos = line.find(',');
    if (!pos || pos==std::string::npos) throw std::invalid_argument("name");
    auto digits = line.substr(pos+1);
    if (digits.empty() || digits.size()>3) throw std::invalid_argument("score");
    int n=0;
    for (char c : digits) {
        if (c<'0' || c>'9') throw std::invalid_argument("digit");
        n=n*10+(c-'0');
    }
    if (n>100) throw std::invalid_argument("range");
    return {line.substr(0,pos),n};
}
bool passes(int score) { return score>=50; }
std::string render(const Row& r, bool pass) {
    return r.name+(pass ? " passed" : " failed");
}
int main() {
    for (auto line : {"Mira,82","Bo,49","Kai,5x","Ana,50"}) {
        try {
            auto row=parse(line);
            std::cout << render(row,passes(row.score)) << "\n";
        } catch (const std::invalid_argument& e) {
            std::cout << "row error " << e.what() << "\n";
        }
    }
    assert(passes(50) && !passes(49));
}
```

```text
Mira passed
Bo failed
row error digit
Ana passed
```

## Reading the result

The parser rejects invalid characters before evaluating the score. Restricting the digit count also bounds intermediate arithmetic. Parsing and copying the name take O(line length) time and storage. The grade comparison is constant time. A batch importer can store row numbers and error categories separately from accepted records and apply an explicit all-or-nothing or partial-import policy.

## Interview questions

### Where should a new language translation live?

The rendering layer can translate labels without changing numeric policy or input parsing.

### Should invalid input always throw?

A typed parse result is often better for expected bulk errors. The important property is that the failure cannot masquerade as a valid grade.

### How does this differ from single responsibility?

Separation of concerns describes how distinct decisions are isolated across a system. Single responsibility helps assess whether an individual component has independent reasons to change. They often lead to similar boundaries.

## Revision

Translate the raw format once, evaluate validated data and render results separately. Give invalid input its own observable outcome.
