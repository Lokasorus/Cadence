"""Browser journeys for built React exercises."""
from playwright.sync_api import expect


def check(page, key):
    def click(name):
        page.get_by_role("button", name=name, exact=True).click()

    def status(text):
        expect(page.locator("#report")).to_have_text(text)

    if key == "mern-components":
        click("Open Grid")
        status("Selected Grid")
        expect(page.get_by_role("button", name="Open Untitled")).to_be_disabled()
    elif key == "mern-keys":
        page.get_by_label("Note for CSS").fill("Keep this")
        click("Reverse")
        expect(page.locator("li").first).to_contain_text("JS")
        expect(page.get_by_label("Note for CSS")).to_have_value("Keep this")
        expect(page.get_by_label("Note for JS")).to_have_value("")
    elif key == "mern-snapshot":
        click("Record")
        status("Count 1, recorded 0")
        click("Record")
        status("Count 2, recorded 1")
    elif key == "mern-batch":
        click("Replace twice")
        status("1 point")
        click("Increment twice")
        status("3 points")
        click("Reset then add")
        status("1 point")
    elif key == "mern-controlled":
        field = page.get_by_label("Task title")
        field.fill("   ")
        field.press("Enter")
        status("Enter a title")
        field.fill("  Graphs ")
        field.press("Enter")
        status("Saved Graphs")
        expect(field).to_have_value("")
        field.fill("graphs")
        click("Add")
        status("Already listed")
        expect(page.locator("li")).to_have_count(1)
    elif key == "mern-derived":
        page.get_by_label("Find").fill("js")
        status("1 of 3")
        page.get_by_label("Open only").check()
        status("0 of 3")
        page.get_by_label("Find").fill("")
        status("2 of 3")
        expect(page.locator("li")).to_have_count(2)
    elif key == "mern-effects":
        click("Send CSS")
        status("CSS 1")
        click("Switch")
        click("Send CSS")
        status("JS 0")
        click("Send JS")
        status("JS 1")
        click("Switch")
        click("Send CSS")
        status("CSS 2")
    elif key == "mern-refs":
        click("Edit")
        field = page.get_by_label("Title")
        expect(field).to_be_focused()
        field.fill("   ")
        click("Save")
        expect(field).to_be_focused()
        status("Title required")
        field.fill(" DOM ")
        click("Save")
        status("DOM")
        expect(page.get_by_role("button", name="Edit")).to_be_focused()
    elif key == "mern-hooks":
        click("Add CSS")
        click("Add CSS")
        status("CSS 2, JS 0")
        expect(page.get_by_role("button",name="Add CSS")).to_be_disabled()
        click("Add JS")
        click("Clear CSS")
        status("CSS 0, JS 1")
    elif key == "mern-timer":
        page.clock.install()
        page.evaluate("""() => {
          const active = new Set();
          const add = window.setInterval, remove = window.clearInterval;
          window.setInterval = (...args) => {
            const id = add(...args);
            active.add(id);
            return id;
          };
          window.clearInterval = id => {active.delete(id); remove(id)};
          window.intervalCount = () => active.size;
        }""")
        click("Start")
        page.clock.fast_forward(3100)
        click("Pause")
        status("3 seconds")
        page.clock.fast_forward(4000)
        status("3 seconds")
        click("Start")
        page.clock.fast_forward(2100)
        click("Pause")
        status("5 seconds")
        click("Reset")
        status("0 seconds")
        click("Start")
        expect(page.get_by_role("button", name="Pause")).to_be_visible()
        page.wait_for_function("window.intervalCount() === 1", polling=25)
        click("Hide")
        page.wait_for_function("window.intervalCount() === 0", polling=25)
        page.clock.fast_forward(2000)
        click("Show")
        status("0 seconds")
    else:
        raise AssertionError("Missing React journey for " + key)
