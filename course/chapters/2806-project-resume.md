{"id": "project-resume", "p": "ai", "g": "Generative AI", "title": "Resume analyzer", "level": "Intermediate", "tags": ["Help a writer locate evidence for a résumé claim", "Projects"], "prerequisites": "Structured extraction, string matching and privacy", "related": ["ai-privacy", "ai-responsible", "llm-structured"], "sources": {"NIST · Privacy Framework": "https://www.nist.gov/privacy-framework", "NIST · Generative artificial intelligence profile": "https://www.nist.gov/publications/artificial-intelligence-risk-management-framework-generative-artificial-intelligence", "Python · Regular expression operations": "https://docs.python.org/3/library/re.html"}, "date": "2027-01-01", "module": "Projects"}

## Help a writer locate evidence for a résumé claim

A student has used SQL on a project but mentions it only in a skills list. A writing assistant can help them find the gap between a declared skill and a concrete account of using it. An absent phrase says little about a person's ability. The product should help the document's author revise their own text, leaving all judgments about qualifications outside its scope.

Start with the author's selected skills and an excerpt they agree to analyze. Preserve the original excerpt, including punctuation and capitalization. An extracted claim is useful when the author can trace it back to an exact line and decide whether the wording is accurate. Suggest questions that elicit real details. Inventing a latency improvement to make a bullet sound stronger would create a false claim.

## Design a conservative evidence rule

Recognize aliases as whole terms. For instance, matching the letters SQL anywhere would also match NoSQL. A mention in “Python course planned” does not describe a delivered project. A sentence with a past-tense action can be a useful candidate for review, but negation and future intent need special handling. Store a review state for uncertain matches instead of assigning them to a stronger category.

The exercise runs entirely in memory on a fabricated résumé excerpt. It leaves out names and contact information. A larger application should let the writer select and delete input, keep logs free of raw passages, and disclose any transfer to an external inference service.

```dot
"Selected bullets" -> "Locate exact terms"
"Skill aliases" -> "Locate exact terms"
"Locate exact terms" -> "Review context"
"Review context" -> "Show original line"
"Review context" -> "Ask for an example"
```

## Worked example

Analyze five bullets and four requested technologies. The SQL claim is supported by a project line that uses an alias. A separate sentence includes NoSQL. The Python plan and a negated Docker sentence should remain review items. An unmentioned technology prompts the author for information without adding it to the résumé.

## Implementation

Save as `project-resume.py` and run `python project-resume.py` with Python 3.11 or newer.

```python
import re

aliases = {"SQL": ["SQL", "PostgreSQL"], "Python": ["Python"],
           "Docker": ["Docker"], "Java": ["Java"]}
bullets = [
    "Built a local dashboard with PostgreSQL.",
    "Evaluated a NoSQL store.",
    "Python course planned.",
    "Did not deploy using Docker.",
    "Implemented a JavaScript chart."
]
actions = re.compile(r"\b(built|implemented|tested|deployed|evaluated)\b", re.I)
caution = re.compile(r"\b(not|never|planned|plan|learning|without)\b", re.I)

def inspect(lines, terms):
    pattern = re.compile(r"(?<!\w)(?:" + "|".join(map(re.escape, terms))
                         + r")(?!\w)", re.I)
    rows = []
    for line_no, line in enumerate(lines, 1):
        match = pattern.search(line)
        if not match:
            continue
        supported = actions.search(line) and not caution.search(line)
        state = "candidate" if supported else "review"
        rows.append((line_no, match.span(), state, line))
    return rows

for skill, names in aliases.items():
    rows = inspect(bullets, names)
    if not rows:
        print(skill, "No mention. Is there a relevant example?")
        continue
    for number, (a, b), state, original in rows:
        print(skill, number, state, original[a:b])
        if state == "candidate":
            print("What did you build and how did you verify it?")
        else:
            print("Does this describe work you completed?")

assert not inspect(["Evaluated NoSQL."], ["SQL"])
assert inspect(["Tested without Docker."], ["Docker"])[0][2] == "review"
assert inspect(["Built a C++ parser."], ["C++"])[0][1] == (8, 11)
```

```text
SQL 1 candidate PostgreSQL
What did you build and how did you verify it?
Python 3 review Python
Does this describe work you completed?
Docker 4 review Docker
Does this describe work you completed?
Java No mention. Is there a relevant example?
```

## Reading the result

The PostgreSQL span points back to the first bullet. The matcher skips the embedded terms in NoSQL and JavaScript. The final assertion checks punctuation in C++, where a conventional word boundary after the last plus sign could fail. The span is half-open, so slicing the original text recovers exactly the characters the author should inspect.

The rule sees “Built a dashboard after attending a Python talk” as a possible Python example. The relationship between the action and the tool is ambiguous. A stronger model could propose a subject, action, object and tool, each anchored to the excerpt. Validate each span and let the author decide whether the relationship is true.

## Evaluate the writing experience

Review false claims, missed aliases and the usefulness of the follow-up question. Include informal phrasing, several languages and nontraditional project descriptions. Track whether suggestions are supported by the selected text. Avoid using the number of matches as a score, ranking candidates or drawing inferences from personal details. A good outcome is a clearer, accurate document under its author's control.

## Interview questions

### Why return a span alongside a normalized skill?

The normalized label supports grouping while the exact span lets the writer verify the interpretation and correct an alias.

### Can the assistant add a plausible performance metric?

It can ask which measurement was collected and under which conditions. A number should appear only when the author supplies and confirms it.

### How should an assistant handle a missing term?

Ask whether the writer has an example they want to include. Absence from the selected excerpt does not establish absence of experience.

## Revision

Keep feedback grounded in author-selected text. Separate mentions from evidence candidates, preserve uncertain cases and ask for confirmation before rewriting.
