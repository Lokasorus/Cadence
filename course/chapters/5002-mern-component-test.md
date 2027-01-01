{"id": "mern-component-test", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "React component and accessibility tests", "level": "Intermediate", "tags": ["Test a component through its accessible controls", "MERN testing and projects"], "prerequisites": "React events, native buttons and accessible naming", "related": ["mern-components", "mern-keyboard"], "sources": {"Locators | Playwright": "https://playwright.dev/docs/locators", "Assertions | Playwright": "https://playwright.dev/docs/test-assertions", "Labeling Controls | Web Accessibility Initiative (WAI) | W3C": "https://www.w3.org/WAI/tutorials/forms/labels/"}, "date": "2027-01-01", "project": true}

## Test a component through its accessible controls

A completion toggle changes color after a click. A test that checks a CSS class passes, yet a keyboard learner cannot find the control because it was replaced with a clickable div. Decide what a user should be able to observe. The test should identify the control by its role and accessible name, activate it through a keyboard and verify the resulting name and count.

The test target is one React component mounted on an otherwise empty page. Express serves the built shell and has no application endpoint. Playwright drives a real browser. This gives a narrow component exercise with browser focus and event behavior, at the cost of more startup work than a pure unit test. The locator describes the control anew after React updates its name.

## Verify a round trip

A native button provides standard keyboard activation. The first label describes the action Complete Grid. After completion the action changes to Undo Grid. A separate status region summarizes the current count. Checking both makes it harder for a stale label or an incorrect summary to pass. Use retrying expectations that wait for a visible condition rather than sleeping for a guessed render delay.

```dot
"Focus button" -> "Complete Grid" [label="role and name"]
"Complete Grid" -> "Status 1" [label="Space"]
"Status 1" -> "Undo Grid" [label="focus remains"]
"Undo Grid" -> "Status 0" [label="Enter"]
```

## Worked example

Open a fresh page. The first Tab focuses the only control. Space marks Grid complete. The accessible action now reads Undo Grid and the status reports one of one. Focus should remain on the same button. Press Enter to restore zero. Removing the accessible name or rendering two equally named controls should make the role locator fail.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-component-test`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished. To run the included test with a fresh server, install `python -m pip install playwright==1.66.1` and `python -m playwright install chromium` using Python 3.12. In another terminal run `python check.py URL` with the printed address in place of URL. The test can also use a Chrome executable specified by CHROME_BIN.

@@project

```text
0 of 1 complete
```

## Reading the result

Run the supplied Python test while the temporary server is active. The browser checks wait for hydration of the control before pressing Tab. A later refactor that inserts navigation before the button would change that tab-order assumption. Adjust the test to the intended page structure instead of selecting by an arbitrary element index.

Keyboard handling, focus and computed roles are only part of accessibility. This check does not assess color contrast, zoom layout or actual spoken announcements. Include a separate manual assistive technology review before making those claims.

## Interview questions

### Why match by role instead of a CSS selector?

A role and name connect the test to a user-facing contract. A class may survive a broken element replacement. For repeated rows scope the locator to a named region first.

### Why check focus after the name changes?

Replacing the entire button can make the new label look correct while keyboard focus returns to the document. Preserving the physical control usually avoids that interruption.

### When would a smaller component test be preferable?

Use a lightweight renderer for many data variants that do not depend on browser behavior. Retain a real browser check for keyboard defaults, focus and integration with the built bundle.

## Revision

Test behavior at a meaningful boundary. Assert role, accessible name, focus and visible result through a reversible keyboard journey.
