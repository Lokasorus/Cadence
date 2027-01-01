{"id": "mern-lazy", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Code splitting and lazy loading", "level": "Advanced", "tags": ["Download the revision chart only when requested", "Advanced React"], "prerequisites": "ES module imports and React state", "related": ["mern-modules", "mern-boundary"], "sources": {"lazy – React": "https://react.dev/reference/react/lazy", "<Suspense> – React": "https://react.dev/reference/react/Suspense", "Building for Production | Vite": "https://vite.dev/guide/build"}, "date": "2027-01-01", "project": true}

## Download the revision chart only when requested

Most visits to the planner end after choosing a task. A detailed revision chart is useful occasionally. Including all chart code on the initial path makes every visitor pay its download and parse cost. A dynamic import can move that cost to the moment the learner asks for the chart.

React.lazy takes a function that returns a promise for a module whose default export is a component. Defining the lazy component at module scope gives React a stable component type across renders. The build tool sees the dynamic import and can emit a separate JavaScript chunk. A chunk is a generated file containing part of the module graph.

## Plan for the first visit

Suspense supplies a fallback while the selected subtree is waiting for its code. Keep the toggle and heading outside so they remain available. Once the import resolves, React can render the chart. The diagram separates fetching code from rendering the same component again later. Closing the chart unmounts its UI. It does not intentionally unload the imported module.

```dot
"Initial bundle" -> "Closed view" [label="no panel import"]
"Closed view" -> "Loading fallback" [label="show chart"]
"Loading fallback" -> "Panel chunk" [label="dynamic import"]
"Panel chunk" -> "Meter" [label="default export"]
"Meter" -> "Closed view" [label="hide chart"]
```

## Worked example

The starting view reports Chart closed. Open the Network panel, filter JavaScript requests and choose Show chart. The deployment build requests the Panel chunk. Three of the five synthetic reviews are complete, so the meter displays three with a maximum of five. Choose Hide chart to restore the initial state. Reopen it in the same document and the resolved component can be reused.

## Implementation

Copy the four files below into an empty directory or use a disposable copy of `course/examples/mern-lazy`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
Chart closed
```

## Reading the result

The extra source file is required. Supplying only a named export leaves the lazy loader without its expected default. An empty review list has no meaningful maximum, so the component renders a message instead of constructing a zero-range meter. The browser check inspects requested resources before and after the click to distinguish conditional display from actual deferred loading.

The tiny panel demonstrates the mechanism. Splitting such a small real component can cost more in request overhead than it saves. Compare first-load bytes, parse time and the first chart-open delay using representative data. A rejected import needs an error boundary as well as the loading fallback. Retaining old versioned files during a release reduces failures from cached pages.

## Interview questions

### Why declare lazy outside App?

Recreating the component type during rendering can reset local state. A stable declaration also makes the loading boundary easy to identify.

### What if the fallback never appears visibly?

A cached module may resolve before the browser paints it. Inspect the request timeline under a controlled delay. Avoid adding artificial latency to force a spinner.

### Does splitting make first use faster?

It removes work from startup when genuinely deferred but can add a later network round trip. For a highly likely action consider preloading on an intent signal and measure unnecessary downloads too.

## Revision

Inspect the production requests. Keep a stable lazy declaration and a complete default export. Provide both loading and failure recovery and weigh delayed cost against startup savings.
