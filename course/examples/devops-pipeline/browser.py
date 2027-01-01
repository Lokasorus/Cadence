import os, sys
from playwright.sync_api import sync_playwright, expect

base = sys.argv[1].rstrip("/")
def click(p, name):
    p.get_by_role("button", name=name, exact=True).click()

def login(p, name):
    p.goto(base)
    p.get_by_label("Learner").select_option(label=name)
    p.get_by_label("Passphrase").fill("local-study-demo")
    click(p,"Sign in")
    expect(p.get_by_role("heading",name=name+" workspace")).to_be_visible()
    expect(p.get_by_text("No matching tasks")).to_be_visible()

def add(p, title, note):
    p.get_by_label("Title",exact=True).fill(title)
    p.get_by_role("textbox",name="Note",exact=True).fill(note)
    with p.expect_response(lambda r: r.url == base+"/api/tasks"
                           and r.request.method == "POST") as result:
        click(p,"Add task")
    assert result.value.status == 201
    expect(p.locator("#report")).to_have_text("Saved "+title)
    return result.value.json()["id"]

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("CHROME_BIN"))
    first = browser.new_context(viewport={"width":390,"height":820})
    second = browser.new_context()
    a, b = first.new_page(), second.new_page()
    login(a,"Mira")
    click(a,"Add task")
    expect(a.locator("#report")).to_have_text("Enter a title")
    one = add(a,"Grid","Mira draft")
    add(a,"Flex","Layout")
    add(a,"Trees","JS")
    titles = a.locator("li strong")
    expect(titles).to_have_text(["Flex","Grid"])
    click(a,"Next")
    expect(titles).to_have_text(["Trees"])
    click(a,"Previous")
    a.get_by_label("Sort").select_option("new")
    expect(titles).to_have_text(["Trees","Flex"])
    a.get_by_label("Search").fill("GRID")
    expect(titles).to_have_text(["Grid"])
    assert a.evaluate("document.documentElement.scrollWidth<=innerWidth")
    old = first.new_page()
    old.goto(base)
    old.get_by_label("Search").fill("Grid")
    click(old,"Edit Grid")
    click(a,"Edit Grid")
    a.get_by_role("textbox",name="Note",exact=True).fill("Mira updated")
    click(a,"Save changes")
    expect(a.locator("#report")).to_have_text("Saved Grid")
    old.get_by_role("textbox",name="Note",exact=True).fill("Older draft")
    click(old,"Save changes")
    expect(old.locator("#report")).to_contain_text("Changed elsewhere")
    expect(old.get_by_role("textbox",name="Note",exact=True)).to_have_value("Older draft")
    click(old,"Refresh")
    expect(old.get_by_text("Mira updated")).to_be_visible()
    login(b,"Leon")
    two = add(b,"Linear","Leon note")
    assert second.request.get(base+"/api/tasks/"+one).status == 404
    assert first.request.get(base+"/api/tasks/"+two).status == 404
    assert first.request.get(base+"/api/tasks/"+one).json()["note"] == "Mira updated"
    assert "Mira" not in second.request.get(base+"/api/tasks").text()
    proof = second.request.get(base+"/api/session").json()["proof"]
    headers = {"x-csrf-token":proof}
    assert second.request.put(base+"/api/tasks/"+one,headers=headers,
        data={"title":"Grid","note":"other","revision":2}).status == 404
    assert second.request.post(base+"/api/tasks",headers=headers,
        data={"title":" ","note":""}).status == 422
    click(a,"Sign out")
    expect(a.get_by_role("button",name="Sign in")).to_be_visible()
    assert first.request.get(base+"/api/tasks").status == 401
    assert second.request.get(base+"/api/tasks/"+two).status == 200
    browser.close()
print("planner isolation, editing, search, pages, conflict and logout passed")
