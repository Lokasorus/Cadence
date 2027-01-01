import os, sys
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
    page = browser.new_page()
    page.goto(sys.argv[1])
    button = page.get_by_role("button",name="Complete Grid")
    expect(button).to_be_visible()
    page.keyboard.press("Tab")
    expect(button).to_be_focused()
    page.keyboard.press("Space")
    expect(page.get_by_role("status")).to_have_text("1 of 1 complete")
    expect(page.get_by_role("button",name="Undo Grid")).to_be_focused()
    page.keyboard.press("Enter")
    expect(page.get_by_role("status")).to_have_text("0 of 1 complete")
    expect(button).to_be_focused()
    browser.close()
print("keyboard round trip passed")
