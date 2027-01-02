"""Run against the local companion on a new profile. Does not use a live API key."""
from pathlib import Path
import os,sys
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"runner"))
from checkout import REFERENCE,FIXED_TEST
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ["CHROME_BIN"])
    p=b.new_page()
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    def click(name):p.get_by_role("button",name=name,exact=True).first.click()
    p.goto("http://127.0.0.1:8769/#practice")
    click("Assessment")
    p.select_option("#px_preset","Checkout incident")
    click("Start assessment")
    click("Run sample")
    p.locator("#pxOutput").filter(has_text="Sample failed").wait_for(timeout=90000)
    p.fill("#pxEditor",REFERENCE)
    click("check.py")
    p.fill("#pxEditor",FIXED_TEST)
    click("Run checks")
    p.locator("#pxOutput").filter(has_text="6/6").wait_for(timeout=145000)
    click("Finish")
    click("Submit")
    p.get_by_text("100 / 100 reviewed points",exact=False).first.wait_for()
    assert not errors,errors
    print("Checkout API failed on the starter, passed six groups and the regression, and scored 100/100.")
    b.close()
