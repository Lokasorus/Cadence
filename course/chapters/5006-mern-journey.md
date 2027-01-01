{"id": "mern-journey", "p": "mern", "g": "MERN full stack", "module": "MERN testing and projects", "title": "Playwright user journeys", "level": "Intermediate", "tags": ["Test a learner recovering from a search with no matches", "MERN testing and projects"], "prerequisites": "Playwright locators, React forms and browser requests", "related": ["mern-component-test", "mern-connect"], "sources": {"Installation | Playwright Python": "https://playwright.dev/python/docs/intro", "Locators | Playwright Python": "https://playwright.dev/python/docs/locators", "Network | Playwright Python": "https://playwright.dev/python/docs/network"}, "date": "2027-01-01", "project": true}

## Test a learner recovering from a search with no matches

A test types a search term, sleeps one second and checks whether a list is empty. It passes even when the server never responds because the list is empty during loading too. Test the journey from a known starting condition to a positive statement of the empty state and back. An absence of rows is meaningful only after loading completed successfully.

Use a browser context with its own cookies and storage. Locate controls by their visible role or label. An expectation on the status text retries until the requested condition is observed or the timeout expires. This is different from pausing for a fixed duration, which can be both unnecessarily slow and insufficient on a busy machine.

## Observe both transport and presentation

The initial request loads two lesson titles from Express. A response expectation is registered before navigation so a fast request cannot slip past the listener. The browser then waits for two rendered list items. Search is local in this exercise. It should update the display without reloading the underlying catalogue. Clear should reset the query and restore keyboard focus to the field.

```dot
"Open browser" -> "GET lessons" [label="observe response"]
"GET lessons" -> "Two titles" [label="render"]
"Two titles" -> "No matches" [label="search sql"]
"No matches" -> "Two titles" [label="clear and refocus"]
```

## Worked example

The fixture returns Grid and Flex. The initial count is two. Enter sql and assert the explicit No matches status as well as zero list items. Select Clear and expect the two original titles in order, an empty field and focus on that field. If the service fails, the UI reports Load failed, which cannot accidentally satisfy the empty-state contract.

## Implementation

Copy all files below into an empty folder or use a temporary copy of `course/examples/mern-journey`. With Node.js 26.7 and npm 11.19 run `npm install`, `npm run build` and `node server.mjs` there. Open the printed loopback URL in Chrome. The report shows the initial settled state. Close the tab and stop with Ctrl+C. Remove the temporary folder when finished. To run the included test with a fresh server, install `python -m pip install playwright==1.66.1` and `python -m playwright install chromium` using Python 3.12. In another terminal run `python check.py URL` with the printed address in place of URL. The test can also use a Chrome executable specified by CHROME_BIN.

@@project

```text
2 lessons
```

## Reading the result

The supplied test checks a phone-sized viewport in desktop Chromium. It exercises actual JavaScript, network and DOM behavior. It does not emulate every mobile keyboard or verify a physical Android device. The fixture intentionally uses unique titles as keys. If a later dataset permits duplicates, include a stable ID in the response.

Change the server status to 503 in a temporary copy. The response assertion should identify the backend failure before any search interaction. Restore the route and remove the focus call. The last expectation now catches a separate keyboard regression.

## Interview questions

### Why register the response listener before navigating?

Navigation can immediately start the request. Registering afterward creates a race in which the response may have already arrived. The context manager starts listening first.

### Should the test use a fixed timeout for every step?

Use bounded expectations for observable outcomes. Increase the allowance only when a real operation needs it. A fixed sleep cannot distinguish an unavailable service from a slow one.

### What if search later becomes server-side?

Observe the request for the current query, exercise a delayed earlier response and assert that only the latest result remains visible. Retain the clear and focus checks independently.

## Revision

Start from a verified populated screen. Assert explicit empty feedback and a complete recovery. Wait for observable responses and UI state and keep each test's storage independent.
