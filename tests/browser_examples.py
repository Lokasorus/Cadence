"""Run self-contained, reviewed HTML examples in isolated browser contexts."""
import atexit
from contextlib import contextmanager, ExitStack
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import os
from playwright.sync_api import sync_playwright

_driver = _browser = None


def close():
    if _browser:
        _browser.close()
    if _driver:
        _driver.stop()


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve(root):
    handler = partial(QuietHandler, directory=str(root))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
        thread = Thread(target=server.serve_forever, args=(0.05,), daemon=True)
        thread.start()
        try:
            yield server.server_port
        finally:
            server.shutdown()
            thread.join()


def render(root, html, key, server_url=None):
    global _driver, _browser
    if not _driver:
        _driver = sync_playwright().start()
        atexit.register(close)
        _browser = _driver.chromium.launch(executable_path=os.environ["CHROME_BIN"])
    path = root / "index.html"
    if html is not None:
        path.write_text(html, encoding="utf8")
    page = _browser.new_page(viewport={"width": 800, "height": 720})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    stack = ExitStack()
    try:
        url = path.as_uri()
        if server_url:
            url = server_url
        elif root.name == "dist" or key in {"mern-fetch", "mern-cancel", "mern-origins", "mern-idb", "mern-offline"}:
            port = stack.enter_context(serve(root))
            url = f"http://127.0.0.1:{port}/index.html"
            if key == "mern-origins":
                url += f"?peer={stack.enter_context(serve(root))}"
        page.goto(url)
        page.wait_for_function("document.querySelector('#report')?.textContent.trim().length")
        result = page.locator("#report").inner_text().strip()
        if root.name == "dist" and key != "mern-vite":
            from react_examples import check as check_react
            check_react(page, key)
        else:
            check(page, key)
        assert not errors, (key, errors)
        return result
    finally:
        page.close()
        stack.close()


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
    elif key == "mern-offline":
        page.context.set_offline(True)
        response = page.reload()
        assert response and response.from_service_worker
        page.wait_for_function("document.querySelector('#report').textContent === '3 matches'")
        field = page.get_by_label("Find a lesson")
        for term, count in [(" css ", 2), ("sql", 0), ("", 3)]:
            field.fill(term)
            assert page.get_by_role("listitem").count() == count
            assert page.locator("#report").inner_text() == f"{count} matches"
    elif key == "mern-profiling":
        assert page.locator("li").last.inner_text() == "76"
    elif key == "mern-delegation":
        row = page.locator("li").last
        row.click(position={"x":3,"y":8})
        assert page.locator("li").count() == 2
        row.locator("span").click()
        assert page.locator("li").count() == 1
        page.keyboard.press("Enter")
        assert page.locator("li").count() == 0
        assert page.locator("h1").evaluate("el=>el===document.activeElement")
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
