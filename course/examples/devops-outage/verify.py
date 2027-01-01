import os,sys
from playwright.sync_api import sync_playwright, expect
base = sys.argv[1]
def login(browser,name):
    page = browser.new_page()
    page.goto(base)
    page.get_by_label("Learner").select_option(label=name)
    page.get_by_label("Passphrase").fill("local-study-demo")
    page.get_by_role("button",name="Sign in",exact=True).click()
    expect(page.get_by_role("heading",name=name+" workspace")).to_be_visible()
    return page

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
    try:
        a,b = login(browser,"Mira"),login(browser,"Leon")
        a.get_by_label("Search").fill("Grid")
        expect(a.get_by_text("Mira updated",exact=True)).to_be_visible()
        rows = a.request.get(base+"/api/tasks?q=grid").json()["rows"]
        task, = rows
        assert task["revision"] == 2 and task["note"] == "Mira updated"
        address = base+"/api/tasks/"+task["id"]
        assert b.request.get(address).status == 404
        a.get_by_role("button",name="Edit Grid").click()
        a.get_by_role("textbox",name="Note",exact=True).fill("Recovered")
        a.get_by_role("button",name="Save changes").click()
        expect(a.locator("#report")).to_have_text("Saved Grid")
        saved = a.request.get(address).json()
        assert saved["revision"] == 3 and saved["note"] == "Recovered"
        assert b.request.get(address).status == 404
        print("Mira revision 3, Leon denied before and after")
    finally:
        browser.close()
