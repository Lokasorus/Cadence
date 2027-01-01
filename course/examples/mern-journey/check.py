import os, sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
    context = browser.new_context(viewport={"width":390,"height":800})
    page = context.new_page()
    with page.expect_response("**/api/lessons") as request:
        page.goto(sys.argv[1])
    assert request.value.status == 200
    rows = page.get_by_role("listitem")
    expect(rows).to_have_text(["Grid","Flex"])
    field = page.get_by_label("Find")
    field.fill("sql")
    expect(page.get_by_role("status")).to_have_text("No matches")
    expect(rows).to_have_count(0)
    page.get_by_role("button",name="Clear").click()
    expect(rows).to_have_text(["Grid","Flex"])
    expect(field).to_be_focused()
    expect(field).to_have_value("")
    context.close()
    browser.close()
print("search recovery passed")
