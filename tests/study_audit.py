"""Reconcile a complete set of chapters.py stdout logs with the compiled reader."""
import argparse
from collections import Counter
import json
from pathlib import Path
import re


def expected_runs(meta, source):
    if meta.get("project"):
        return ["project"]
    blocks = re.findall(r"^```(\w+)\n(.*?)^```", source, re.S | re.M)
    return [lang for lang, code in blocks
            if lang not in {"text", "math", "dot"} and not code.startswith("// Fragment")]


def audit(logs):
    actual = Counter()
    for path in logs:
        for line in path.read_text(encoding="utf-8-sig").splitlines():
            match = re.fullmatch(r"(\S+\.md) (\w+) passed", line)
            if match:
                actual[match.groups()] += 1
    bundle = Path("app/src/main/assets/chapters.js").read_text(encoding="utf8")
    chapters = json.loads(bundle.removeprefix("const chapters = ").strip().removesuffix(";"))
    compiled = {c["id"]: c for c in chapters}
    if len(compiled) != len(chapters) or not compiled:
        raise ValueError("Empty bundle or duplicate chapter IDs")
    expected, totals = Counter(), Counter()
    for path in sorted(Path("course/chapters").glob("*.md")):
        source = path.read_text(encoding="utf8")
        meta = json.loads(source.splitlines()[0])
        chapter = compiled.pop(meta["id"])
        sections = chapter["sections"]
        html = "".join(s["html"] for s in sections)
        interview = next(s["html"] for s in sections if s["name"] == "Interview questions")
        questions = interview.count("<h3")
        figures = html.count("<figure")
        formulas = html.count("<math")
        languages = expected_runs(meta, source)
        if (questions < 3 or figures < 1 or not languages or
                source.count("```dot") != figures or source.count("```math") != formulas):
            raise ValueError(f"Check rendered content and examples in {path}")
        expected.update((path.name, language) for language in languages)
        totals.update(chapters=1, diagrams=figures, formulas=formulas, questions=questions,
                      runs=len(languages))
    if compiled:
        raise ValueError(f"Missing sources for {list(compiled)[:5]}")
    if expected != actual:
        raise ValueError(f"Missing {(expected-actual).most_common(5)}, "
                         f"extra {(actual-expected).most_common(5)}")
    print(dict(totals))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("logs", nargs="+", type=Path, help="One full run or disjoint batches")
    audit(parser.parse_args().logs)
