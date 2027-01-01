"""Verify complete coverage and navigation against the independent curriculum plan."""
import argparse
import hashlib
import json
import os
from collections import Counter, defaultdict
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(partial=False):
    plan = Path("course/plan.txt").read_text(encoding="utf8").splitlines()
    expected = []
    for line in plan:
        track, module, titles = line.split(" | ")
        expected.extend((track, module, title) for title in titles.split(";"))
    assets = Path("app/src/main/assets")
    bundle = (assets / "chapters.js").read_text(encoding="utf8")
    chapters = json.loads(bundle.removeprefix("const chapters = ").strip().removesuffix(";"))
    groups = defaultdict(list)
    routes = {"book": "CS core", "lld": "Low-level design", "system": "High-level design",
              "mern":"MERN full stack", "devops":"DevOps and testing",
              "analysis":"Data analysis", "product":"Product management"}
    actual = []
    for c in chapters:
        track = c["g"] if c["p"] == "ai" else routes[c["p"]]
        actual.append((track, c["module"], c["title"]))
        label = c["module"] if c["p"] in ("book","system","lld") else track + " · " + c["module"]
        groups[c["p"], label].append(c["id"])
    original = [(c["id"],c["title"],c["p"],c["g"],c["module"]) for c in chapters[:679]]
    assert hashlib.sha256(json.dumps(original).encode()).hexdigest() == (
        "8ba8833282f0ee202cf7b6d5873ca3d5cd25e3384573c1dd406d6d956ad3dbba"
    ), "Original 679 chapter identities or order changed"
    assert len(expected) == 979
    assert len({c["id"] for c in chapters}) == len(actual)
    status = Path("CONTENT_PROGRESS.md").read_text(encoding="utf8")
    ids = dict(zip(actual, (c["id"] for c in chapters)))
    if partial:
        assert [row for row in expected if row in ids] == actual
    else:
        assert expected == actual, (Counter(expected) - Counter(actual), Counter(actual) - Counter(expected))
        assert "|Pending|" not in status
    assert status.count("|Implemented|") == len(actual)
    for row in expected:
        result = "Implemented|" + ids[row] if row in ids else "Pending|"
        assert "|" + "|".join(row) + "|" + result + "|" in status, row
    brief = Path("MODEL_HANDOFF.md").read_text(encoding="utf8")
    assert f"**{len(actual)} of {len(expected)} chapters implemented, {len(expected)-len(actual)} pending.**" in brief

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ["CHROME_BIN"],
                                             args=["--no-sandbox"])
        page = browser.new_page(viewport={"width": 390, "height": 844})
        page.set_default_timeout(6000)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("""window.Device={
          load(){return '{}'},save(){return true},index(){return '[]'},
          status(){return '1|{}'},book(){return '{}'},shelf(){return '[]'}
        }""")
        page.goto((assets / "index.html").resolve().as_uri())
        for (route, label), ids in groups.items():
            page.evaluate("route => go(route)", route)
            page.locator("#rdFilter").select_option("Chapters")
            page.locator("#rdScope").select_option("This subject")
            page.locator("#rdGroup").select_option(label=label)
            found = page.locator(".rdRow").evaluate_all("rows => rows.map(r=>r.dataset.read)")
            assert found == ids, (route, label, found, ids)
        for phrase, ident in [("Local caching", "hld-local-cache"),
                               ("Agent platform", "capstone-platform")]:
            # Opening a hit switches to that article’s subject and its stored filters.
            page.locator("#rdScope").select_option("All subjects")
            page.locator("#rdQ").fill(phrase)
            page.locator(f'.rdRow[data-read="{ident}"]').click()
            assert page.locator(".rdPaper section").count() >= 5
            page.locator("main").get_by_role("button", name="All readings", exact=True).first.click()
        assert not errors, errors[:3]
        browser.close()
    print(f"{len(actual)} of {len(expected)} planned chapters, {len(groups)} ordered module filters and cross-track search passed")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--partial", action="store_true", help="Verify an in-progress expansion")
    check(parser.parse_args().partial)
