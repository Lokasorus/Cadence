"""Run self-contained, reviewed HTML examples in isolated browser contexts."""
import atexit
import os
from playwright.sync_api import sync_playwright

_driver = _browser = None


def close():
    if _browser:
        _browser.close()
    if _driver:
        _driver.stop()


def render(root, html, key):
    global _driver, _browser
    if not _driver:
        _driver = sync_playwright().start()
        atexit.register(close)
        _browser = _driver.chromium.launch(executable_path=os.environ["CHROME_BIN"])
    path = root / "index.html"
    path.write_text(html, encoding="utf8")
    page = _browser.new_page(viewport={"width": 800, "height": 720})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    try:
        page.goto(path.as_uri())
        page.wait_for_function("document.querySelector('#report')?.textContent.trim().length")
        result = page.locator("#report").inner_text().strip()
        check(page, key)
        assert not errors, (key, errors)
        return result
    finally:
        page.close()


def check(page, key):
    """Additional user journeys exercise native browser behavior."""
    if key == "mern-landmarks":
        assert page.get_by_role("main").count() == 1
        assert page.get_by_role("navigation", name="Lessons").count() == 1
        page.get_by_role("link", name="Jump to lesson").click()
        assert page.evaluate("location.hash") == "#lesson"
    elif key == "mern-forms":
        field = page.get_by_label("Minutes")
        for n, valid in [("",False),("0",False),("30",True),("121",False)]:
            field.fill(n)
            assert field.evaluate("el => el.checkValidity()") == valid
    elif key == "mern-keyboard":
        page.keyboard.press("Tab")
        page.keyboard.press("Space")
        assert page.get_by_role("button").get_attribute("aria-pressed") == "true"
        page.keyboard.press("Enter")
        assert page.get_by_role("button").get_attribute("aria-pressed") == "false"
    elif key == "mern-responsive":
        for width, columns in [(320,1),(599,1),(600,2),(900,2)]:
            page.set_viewport_size({"width":width,"height":700})
            assert page.locator("main").evaluate(
                "m => getComputedStyle(m).gridTemplateColumns.split(' ').length") == columns
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    elif key == "mern-reading-list":
        entry = page.get_by_label("Book title")
        for title in ("  ", "Design", "Design", "Databases"):
            entry.fill(title)
            entry.press("Enter")
        assert page.get_by_role("listitem").count() == 2
        page.get_by_role("button", name="Remove Design", exact=True).click()
        assert page.get_by_role("listitem").count() == 1
        page.get_by_role("button", name="Remove Databases", exact=True).click()
        assert entry.evaluate("el=>document.activeElement===el")
