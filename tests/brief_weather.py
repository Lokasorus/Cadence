"""Check weather labels, outages and city switching through the packaged browser UI."""
import os, subprocess, sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

host = subprocess.Popen(["node", str(Path(__file__).with_name("pair-host.mjs").resolve())],
                        cwd=sys.argv[1], stdout=subprocess.PIPE)
try:
    url = "http://127.0.0.1:%d/" % int(host.stdout.readline())
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ["CHROME_BIN"])
        page = browser.new_page(service_workers="block")
        page.set_default_timeout(7000)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        mode = "backup"

        def respond(route):
            target = route.request.url
            if target.startswith(url + "api/weather"):
                if mode == "backup":
                    return route.fulfill(json={"city":"Dhanbad, India","temperature":18,
                        "rain":0.4,"source":"MET Norway","forecast":True,"interval":3600})
                return route.fulfill(status=503, json={"error":"weather offline"})
            if target.startswith(url + "api/contests"):
                return route.fulfill(json={"items":[]})
            if target.startswith(url):
                return route.continue_()
            if mode == "direct":
                if target.startswith("https://geocoding-api.open-meteo.com/"):
                    return route.fulfill(json={"results":[{"name":"London","country":"UK",
                        "latitude":51.5,"longitude":-0.1}]},headers={"Access-Control-Allow-Origin":"*"})
                if target.startswith("https://api.open-meteo.com/"):
                    return route.fulfill(json={"current":{"temperature_2m":0,"precipitation":0}},
                                        headers={"Access-Control-Allow-Origin":"*"})
            return route.abort()

        def click(name):
            page.get_by_role("button", name=name, exact=True).first.click()

        def city(value):
            click("Personalize")
            page.fill("#city",value)
            click("Save preferences")

        page.route("**/*",respond)
        page.goto(url+"#brief")
        weather = page.locator(".briefBlock").filter(has_text="Weather")
        city('Dhanbad')
        expect(weather).to_contain_text("18 °C")
        expect(weather).to_contain_text("0.4 mm forecast over the next hour")
        expect(weather).to_contain_text("MET Norway")
        mode = "outage"
        click("Refresh")
        expect(weather).to_contain_text("Last available reading")
        city("London")
        expect(weather).to_contain_text("Unavailable")
        assert "Dhanbad" not in weather.inner_text()
        mode = "direct"
        click("Refresh")
        expect(weather).to_contain_text("0 °C")
        expect(weather).to_contain_text("0 mm precipitation")
        assert "Last available" not in weather.inner_text() and not errors,errors
        print("Weather fallback label, stale warning, city isolation and zero reading passed.")
        browser.close()
finally:
    host.terminate()
    host.wait()
