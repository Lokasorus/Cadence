import os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

requests = []
def fixture(route):
    if route.request.url == "https://planner.test/":
        return route.fulfill(path="index.html",content_type="text/html")
    if route.request.url != "https://planner.test/catalogue":
        return route.abort()
    requests.append(route.request.method)
    if len(requests) == 1:
        return route.fulfill(status=503,json={"error":"offline"})
    return route.fulfill(json={"title":"Grid"})

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
    context = browser.new_context(viewport={"width":390,"height":800})
    context.route("**/*",fixture)
    context.tracing.start(screenshots=True,snapshots=True)
    try:
        page = context.new_page()
        page.goto("https://planner.test/")
        state = page.get_by_role("status")
        expect(state).to_have_text("Unavailable")
        button = page.get_by_role("button",name="Retry")
        expect(button).to_be_enabled()
        button.click()
        want = "Flex" if sys.argv[1:] == ["fail"] else "Grid"
        expect(state).to_have_text(want,timeout=3000)
        expect(button).to_be_disabled()
        assert requests == ["GET","GET"]
        print("Unavailable then Grid, two GET requests")
    except Exception:
        context.tracing.stop(path=Path("failure.zip"))
        raise
    else:
        context.tracing.stop()
    finally:
        context.close()
        browser.close()
