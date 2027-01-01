"""Check new study paths against the local reader with a persistent fake journal."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ["CHROME_BIN"])
    t = browser.new_page(viewport={"width": 390, "height": 810})
    errors = []
    t.on("pageerror", lambda error: errors.append(str(error)))
    t.add_init_script("""window.Device={
        load(){return localStorage.getItem('journal') || '{}'},
        save(s){localStorage.setItem('journal',s);return true},
        index(){return '[]'},status(){return '1|{}'},book(){return '{}'},
        shelf(){return '[]'},copy(s){window.copied=s}
    }""")
    t.set_default_timeout(5500)
    t.goto(Path("app/src/main/assets/index.html").resolve().as_uri())

    def nav(title):
        t.locator("aside").get_by_role("button", name=title, exact=True).click()

    def action(title):
        t.locator("main").get_by_role("button", name=title, exact=True).first.click()

    def chapter(key):
        t.locator(f'.rdRow[data-read="{key}"]').click()

    def note(text):
        t.locator("#rdMemo").fill(text)
        action("Save notes")

    nav("System design")
    chapter("hld-local-cache")
    note("Cache test")
    nav("MERN full stack")
    chapter("mern-page")
    note("DOM and layout")
    action("☆ Save")
    action("Mark complete")
    action("Copy")
    assert "<!doctype html>" in t.evaluate("window.copied")
    action("Interview questions")
    assert "DOMContentLoaded" in t.locator(".rdPaper").inner_text()
    action("Read")
    action("All readings")
    nav("Study map")
    t.locator("#constellation").get_by_role("button", name="MERN full stack").click()
    t.locator(".mapItems").get_by_text("From a URL to a rendered page").first.click()
    assert t.locator("#rdMemo").input_value() == "DOM and layout"
    t.reload()
    nav("System design")
    chapter("hld-local-cache")
    assert t.locator("#rdMemo").input_value() == "Cache test"
    nav("MERN full stack")
    t.locator("#rdFilter").select_option("Saved")
    assert t.locator(".rdRow").count() == 1
    chapter("mern-page")
    assert t.locator("#rdMemo").input_value() == "DOM and layout"
    assert t.evaluate("!!db.learn['Chapter mern-page']")
    action("All readings")
    t.locator("#rdFilter").select_option("Chapters")
    def revisit(path, title, key, memo, code, interview):
        nav(path)
        t.locator("#rdQ").fill(title)
        chapter(key)
        assert t.locator(".rdPaper img").count() >= 1
        assert code in t.locator(".rdPaper").inner_text()
        note(memo)
        action("Interview questions")
        assert interview in t.locator(".rdPaper").inner_text()
        t.reload()
        nav("System design")
        chapter("hld-local-cache")
        assert t.locator("#rdMemo").input_value() == "Cache test"
        nav(path)
        chapter(key)
        assert t.locator("#rdMemo").input_value() == memo
        action("All readings")
        t.locator("#rdQ").fill("")

    revisit("DevOps and testing", "Package the MERN planner with Docker",
            "devops-planner", "DB stopped, readiness 503", "PLANNER_CONTAINER",
            "What should block promotion")
    revisit("Data analysis", "Cohort retention and churn",
            "analysis-cohort", "Week three has an unobserved return window", "LEFT JOIN active",
            "Why keep the cohort denominator fixed")
    revisit("Product management", "Defend a build revise or stop decision",
            "product-decision", "Hold for destination safety", "def verdict",
            "Why defer expansion")
    t.context.set_offline(True)
    t.reload()
    t.evaluate("go('product')")
    t.evaluate("document.fonts.ready")
    for w in [360, 560, 561, 800, 1010, 1011, 1150, 1151, 1160, 1500]:
        t.set_viewport_size({"width":w,"height":720})
        # Phone navigation scrolls horizontally. The side rail scrolls vertically.
        t.wait_for_function("""() => {
            const rail = document.querySelector('aside');
            const buttons = [...rail.querySelectorAll('.nav')];
            const fits = innerWidth <= 560 ? rail.scrollHeight <= rail.clientHeight
                                         : rail.scrollWidth <= rail.clientWidth;
            return fits && buttons.length > 0 && buttons.every(b =>
                b.scrollWidth <= b.clientWidth && b.scrollHeight <= b.clientHeight);
        }""")
    for w in [360, 800, 1160, 1500]:
        t.set_viewport_size({"width":w,"height":820})
        for ident in t.evaluate("chapters.filter(c=>c.p in workshop.paths).map(c=>c.id)"):
            assert t.evaluate("""async id => {
              go(chapters.find(c=>c.id===id).p);
              document.querySelector('.rdRow[data-read="'+id+'"]').click();
              const imgs = [...document.querySelectorAll('.rdPaper img')];
              await Promise.all(imgs.map(i=>i.decode()));
              const fits = imgs.length > 0 && document.documentElement.scrollWidth <= innerWidth;
              [...document.querySelectorAll('main button')].find(
                b => b.textContent.trim() === 'All readings').click();
              return fits;
            }""", ident), (w, ident)
    assert not errors, errors[:3]
    print("Archive-independent notes, reload, Study map, interview, copy and expansion layouts passed")
    browser.close()
