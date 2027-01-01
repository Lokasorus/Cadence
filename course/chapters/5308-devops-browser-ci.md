{"id": "devops-browser-ci", "p": "devops", "g": "DevOps and testing", "module": "Integration testing", "title": "Browser tests in CI", "level": "Intermediate", "tags": ["Make a headless browser failure diagnosable", "Integration testing"], "prerequisites": "HTML buttons, HTTP and Python tests", "related": ["mern-journey", "devops-mock-server"], "sources": {"Continuous Integration | Playwright Python": "https://playwright.dev/python/docs/ci", "Isolation | Playwright Python": "https://playwright.dev/python/docs/browser-contexts", "Network | Playwright Python": "https://playwright.dev/python/docs/network", "Trace viewer | Playwright Python": "https://playwright.dev/python/docs/trace-viewer"}, "date": "2027-01-01", "project": true}

## Make a headless browser failure diagnosable

A developer sees an empty result message locally and clicks Retry. The same test on a continuous integration runner occasionally asserts the final title while the page still says Loading. Slowing the suite with a fixed delay makes the failure less frequent and supplies no evidence about which state was wrong.

A headless browser runs the browser engine without an interactive window. A browser context is an isolated session with its own cookies and storage. Use a fresh context, specify a viewport and locate elements by role and accessible name. A retrying assertion waits for a user-visible condition within a bounded timeout. It can succeed quickly when the application is ready.

## Record the failing boundary

This exercise tests a static client and a controlled HTTP response. Playwright intercepts the catalogue request and supplies 503 on the first attempt and Grid on the next. Capture a trace that includes actions, snapshots and screenshots only when an assertion fails. With synthetic data it can show which response arrived and what the page displayed. Keep sensitive data out of traces and restrict artifact access and retention.

The diagram pairs each action with an observable state. The final request count prevents an infinite background retry from being mistaken for recovery through the button.

```dot
"Open page" -> "Request 1" [label="load"]
"Request 1" -> "Unavailable" [label="503"]
"Unavailable" -> "Retry button"
"Retry button" -> "Request 2" [label="click"]
"Request 2" -> "Grid" [label="200"]
```

## Worked example

Use a clean CI workspace. Install `python -m pip install playwright==1.66.1` and `python -m playwright install chromium`. For a prepared Linux runner provision the required browser system libraries in its image. The test can also use an existing Chrome specified by CHROME_BIN. Start with a phone-sized 390 by 800 viewport. After the first request verify the exposed status and the enabled retry button. Click and wait for Grid, then verify exactly two requests.

To rehearse a failure run `python check.py fail`. The expected assertion failure preserves failure.zip. Open it locally with `python -m playwright show-trace failure.zip` and compare the second response with the expectation. Remove the synthetic trace when finished. Return to the normal command for a passing run.

## Implementation

Use a fresh copy of `course/examples/devops-browser-ci` or save all listed files with their relative paths in an empty directory. Use the Python browser package and browser installation described above. The page and interception run entirely within the test browser. Run `python check.py` with Python 3.12 there. Discard the temporary copy after cleanup.

@@project

```text
Unavailable then Grid, two GET requests
```

## Reading the result

The failure switch changes the expected title and leaves the client untouched. A trace showing Grid while the assertion expects Flex points at a bad expectation. If no second request appears, investigate the button and its handler first. A second 503 instead points at the service or fixture.

The browser and rendering are real. All routes are intercepted, including the initial page. No provider was contacted. Keep an additional journey against a local API and database to catch wiring errors. The next integration project exercises that wider boundary.

## Interview questions

### Why choose a role locator?

It reflects how a control is exposed to a user and survives many layout changes. For repeated controls scope the query to the relevant row.

### When should a test wait for a response?

Wait when the response is part of the contract being inspected. Also assert the visible effect because a successful request can still render incorrectly.

### How would you investigate a CI-only timeout?

Compare trace actions, browser version, viewport, fonts and fixture state. Reproduce with the same environment. Increase a deadline only after measuring legitimate latency and checking that the test waits for the right condition.

## Revision

Use fresh contexts, explicit viewports and visible assertions. Preserve synthetic traces on failure. Separate browser realism from dependency realism.
