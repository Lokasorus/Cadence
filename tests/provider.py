"""Exercise Cadence's web settings and fetch adapter. No real keys or external requests."""
from pathlib import Path
import os
import subprocess
import sys
from playwright.sync_api import sync_playwright

host = subprocess.Popen(["node", str(Path(__file__).with_name("pair-host.mjs").resolve())],
                        cwd=sys.argv[1], stdout=subprocess.PIPE)
try:
    url = "http://127.0.0.1:%d/" % int(host.stdout.readline())
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ["CHROME_BIN"])
        page = browser.new_page(service_workers="block")
        page.set_default_timeout(6500)
        token = "cadence-fixture-value"
        errors = []
        requests = []
        page.on("pageerror", lambda error: errors.append(str(error)))

        def route(req):
            url_path = req.request.url
            if url_path.startswith(url):
                return req.continue_()
            if url_path != "https://openrouter.ai/api/v1/chat/completions":
                return req.abort()
            if req.request.method == "OPTIONS":
                return req.fulfill(headers={"Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Headers": "authorization,content-type"})
            requests.append((req.request.headers, req.request.post_data_json))
            req.fulfill(status=status, json=body, headers={"Access-Control-Allow-Origin": "*"})

        page.route("**/*", route)
        page.goto(url + "#practice")

        def click(label):
            page.get_by_role("button", name=label, exact=True).click()

        click("Set up OpenRouter")
        click("Add key")
        page.fill("#tempSecret", token)
        click("Use for this session")
        good = {"model": "fixture", "choices": [{"message": {"content": "OK"}}]}
        for status, body, marker in [
            (200, good, "Connected · fixture"),
            (401, {}, "Check your OpenRouter key"),
            (429, {}, "rate limit"),
            (200, {"error": {"code": 503, "message": token}}, "free model is unavailable"),
            (200, {"choices": [{"message": {"content": " "}}]}, "No visible answer"),
        ]:
            click("Test connection")
            page.get_by_text(marker, exact=False).first.wait_for()
            headers, data = requests[-1]
            assert headers["authorization"] == "Bearer " + token
            assert "cookie" not in headers and "referer" not in headers
            assert data["model"] == "openrouter/free" and data["max_tokens"] == 384
            assert len(data["messages"]) == 2 and data["messages"][1]["content"] == "Reply with OK."
            assert token not in str(data) and token not in page.locator("body").inner_text()
        status, body = 200, good
        for label, name in [("GLM 5.3 Free", "z-ai/glm-5.3:free"), ("Gemma 4 31B", "google/gemma-4-31b-it:free")]:
            click(label)
            click("Test connection")
            page.get_by_text("Connected · fixture").first.wait_for()
            assert requests[-1][1]["model"] == name
        assert token not in page.evaluate("JSON.stringify([localStorage,sessionStorage])")
        click("Remove key")
        click("Remove key")
        page.get_by_text("Key needed").wait_for()
        click("Add key")
        page.fill("#tempSecret", token)
        click("Use for this session")
        page.reload()
        page.get_by_text("Set up OpenRouter").wait_for()
        assert len(requests) == 7 and not errors, errors
        print("All free model settings, authentication, errors, empty replies, removal and reload passed with a simulated provider.")
        browser.close()
finally:
    host.terminate()
    host.wait()
