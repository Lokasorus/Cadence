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
    elif key == "mern-reducer":
        click("Complete CSS")
        status("1 complete")
        click("Complete CSS")
        status("1 complete")
        click("Complete JS")
        status("2 complete")
        click("Undo CSS")
        status("1 complete")
    elif key == "mern-routes":
        page.get_by_label("Scratch").fill("stay")
        page.get_by_role("link", name="Task 7").click()
        status("Grid")
        page.get_by_role("link", name="Missing task").click()
        status("No such task")
        expect(page.get_by_label("Scratch")).to_have_value("stay")
        page.go_back()
        status("Grid")
    elif key == "mern-history":
        box = page.get_by_label("Find")
        box.fill("C++ &")
        click("Search")
        status("C++ &")
        assert "q=C%2B%2B+%26" in page.url
        box.fill("Grid")
        click("Search")
        status("Grid")
        page.go_back()
        status("C++ &")
        expect(box).to_have_value("C++ &")
        page.reload()
        status("C++ &")
    elif key == "mern-query":
        click("JS")
        status("JS 2, loads 2")
        click("CSS")
        status("CSS 1, loads 2")
        click("Refresh")
        status("CSS 1, loads 3")
    elif key == "mern-optimistic":
        click("Complete")
        status("Saving done")
        click("Reject")
        status("Open, retry")
        click("Complete")
        click("Confirm")
        status("Done")
    elif key == "mern-form-errors":
        click("Schedule")
        status("2 fields need attention")
        title = page.get_by_label("Title")
        minutes = page.get_by_label("Minutes")
        expect(title).to_be_focused()
        title.fill("React")
        minutes.fill("121")
        click("Schedule")
        expect(minutes).to_be_focused()
        expect(minutes).to_have_attribute("aria-invalid","true")
        minutes.fill("120")
        click("Schedule")
        status("React for 120 minutes")
        expect(page.get_by_role("alert")).to_have_count(0)
    elif key == "mern-boundary":
        page.get_by_label("Note").fill("save me")
        click("Load broken")
        status("Details unavailable")
        click("Retry")
        status("Grid")
        expect(page.get_by_label("Note")).to_have_value("save me")
    elif key == "mern-lazy":
        assert not any("Panel-" in res for res in page.evaluate("performance.getEntriesByType('resource').map(e=>e.name)"))
        click("Show chart")
        status("3 of 5")
        assert any("Panel-" in res for res in page.evaluate("performance.getEntriesByType('resource').map(e=>e.name)"))
        click("Hide chart")
        status("Chart closed")
    elif key == "mern-profile":
        click("Toggle contrast")
        status("10000 matches, showing 25")
        page.get_by_label("Find").fill("item 999")
        status("11 matches, showing 11")
        page.get_by_label("Find").fill("missing")
        status("0 matches, showing 0")
    elif key == "mern-dashboard":
        click("Review CSS")
        status("1 done, 2 visible")
        page.get_by_label("Due only").check()
        status("1 done, 1 visible")
        click("Undo CSS")
        status("0 done, 2 visible")
        page.get_by_label("Search").fill("none")
        status("0 done, 0 visible")
        click("Clear filters")
        status("0 done, 2 visible")
    elif key == "mern-connect":
        click("Next")
        status("2 SQL")
        click("Next")
        status("No lesson")
        click("Restart")
        status("1 Grid")
    elif key == "mern-shared":
        box = page.get_by_label("Title")
        box.fill("   ")
        click("Add")
        status("Invalid title")
        box.fill("  Grid ")
        click("Add")
        status("Saved Grid")
        assert page.request.post(page.url + "api/tasks",data={"title":5}).status == 422
    elif key == "mern-retry":
        click("Retry")
        status("No lessons")
        click("Reload")
        status("Grid")
    elif key == "mern-server-form":
        box = page.get_by_label("Title")
        box.fill("grid")
        click("Create")
        status("Title already used")
        expect(box).to_have_value("grid")
        expect(box).to_be_focused()
        box.fill("Promises")
        click("Create")
        status("Saved Promises")
        expect(box).to_have_value("")
    elif key == "mern-restore":
        click("Start demo")
        status("Signed in as A")
        page.reload()
        status("Signed in as A")
        click("Sign out")
        status("Signed out")
        page.reload()
        status("Signed out")
    elif key == "mern-invalidate":
        click("Add JS")
        status("Grid, JS")
        page.reload()
        status("Grid, JS")
    elif key == "mern-sse":
        click("Publish")
        status("Revision 1")
        page.reload()
        status("Revision 1")
    elif key == "mern-jobs":
        click("Queue export")
        status("Ready after 2 attempts")
        click("Queue export")
        status("Ready after 2 attempts")
        assert page.request.get(page.url + "api/stats").json() == {"created":1}
    elif key == "mern-trace":
        with page.expect_response("**/api/tasks") as response:
            click("Load tasks")
        status("2 tasks, correlation verified")
        assert response.value.headers.get("x-request-id")
    elif key == "mern-inbox":
        other = page.context.browser.new_page()
        try:
            other.goto(page.url)
            expect(other.locator("#report")).to_have_text("Grid open")
            click("Claim")
            status("Grid claimed")
            other.get_by_role("button",name="Claim").click()
            expect(other.locator("#report")).to_have_text("Changed elsewhere")
            other.get_by_role("button",name="Refresh").click()
            expect(other.locator("#report")).to_have_text("Grid claimed")
        finally:
            other.close()
    elif key == "mern-component-test":
        click("Complete Grid")
        status("1 of 1 complete")
        click("Undo Grid")
        status("0 of 1 complete")
    elif key == "mern-journey":
        field = page.get_by_label("Find")
        field.fill("sql")
        status("No matches")
        click("Clear")
        status("2 lessons")
    elif key == "mern-booking":
        other = page.context.browser.new_page()
        try:
            other.goto(page.url)
            expect(other.locator("#report")).to_have_text("1 seat available")
            click("Reserve")
            status("Confirmed")
            other.get_by_role("button",name="Reserve").click()
            expect(other.locator("#report")).to_have_text("No seat left")
            page.reload()
            status("Confirmed")
            assert page.request.get(page.url + "api/seat").json()["remaining"] == 0
        finally:
            other.close()
    elif key == "mern-orders":
        click("Order two")
        status("1 left, 1 order")
        click("Order two")
        status("Insufficient stock")
        click("Refresh")
        status("1 left, 1 order")
    elif key == "mern-planner":
        expect(page.get_by_role("button", name="Sign in")).to_be_visible()
    else:
        raise AssertionError("Missing React journey for " + key)
