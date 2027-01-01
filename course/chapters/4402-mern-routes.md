{"id": "mern-routes", "p": "mern", "g": "MERN full stack", "module": "Advanced React", "title": "Routing layouts and nested views", "level": "Intermediate", "tags": ["Keep the planner shell mounted while task details change", "Advanced React"], "prerequisites": "Component identity, URLs and conditionals", "related": ["mern-keys", "mern-components"], "sources": {"Routing | React Router": "https://reactrouter.com/start/declarative/routing", "Outlet | React Router": "https://reactrouter.com/api/components/Outlet", "Navigating | React Router": "https://reactrouter.com/start/declarative/navigating"}, "date": "2027-01-01", "project": true}

## Keep the planner shell mounted while task details change

A learner writes a scratch note in the planner header and opens a task. The note vanishes because each screen recreated the entire header. A second problem appears when the learner presses Back and the address bar no longer matches the task on screen. A route tree can express both the shared layout and the changing content.

A route associates a location pattern with a UI element. Nested child routes can render inside the parent's Outlet. A layout placed above the changing child can retain its component identity across navigation. An index route supplies the default content at the parent location. A segment beginning with a colon captures a dynamic value from the URL.

## Pick a URL format the server supports

This static exercise uses a hash router. The fragment after the hash carries the route while the server receives a request for the document path. That lets a simple file server handle reloads. Applications using ordinary path-based history instead need their server to return the correct document for direct navigation. Either way, the route parameter is text and a matching pattern is no guarantee the requested task exists.

```dot
"Planner layout" -> "Scratch field" [label="stays mounted"]
"Planner layout" -> "Outlet" [label="child location"]
"Outlet" -> "Index" [label="root"]
"Outlet" -> "Detail" [label="tasks / id"]
"Detail" -> "Grid" [label="7"]
"Detail" -> "Missing" [label="99"]
```

## Worked example

Type stay into Scratch. Choose Task 7. The fragment becomes #/tasks/7 and the outlet displays Grid. Choose Missing task and the parameter becomes 99. The pattern still matches but the map lookup fails. Press Back and Grid returns. The layout's input retains stay throughout. A path outside the tasks pattern uses the catch-all child instead.

## Implementation

Copy the three files below into an empty directory or use a disposable copy of `course/examples/mern-routes`. Use Node.js 26.7 and npm 11.19. Run `npm install` and `npm run build`, then `python -m http.server 8000 --bind 127.0.0.1 --directory dist` with Python 3.12. Visit `http://127.0.0.1:8000/` in Chrome. The recorded output is the initial status. Stop with Ctrl+C and discard the copy.

@@project

```text
Select a task
```

## Reading the result

A URL change with an unchanged heading and a blank detail area often indicates a missing Outlet. A valid route that always displays No such task suggests a key mismatch. The map here deliberately uses strings to match the router's parameter type. The fallback distinguishes a valid path with missing data from an unknown location.

Keeping a layout mounted preserves local UI through child navigation. A browser reload still constructs a fresh application. Persist meaningful scratch notes separately if they must survive reloads. Also consider moving focus to a new detail heading for keyboard navigation when changing pages.

## Interview questions

### Why use a Link instead of a click-only span?

It expresses navigation through a real link with keyboard and browser behavior. A button is appropriate for an action that does not identify another location.

### What if each task needs its own draft?

Detail can be reused for different parameters. Key the editor by ID to reset it on a switch, or store drafts by ID above the outlet if returning should recover them.

### Can a route guard enforce access to a private task?

A client can hide controls and redirect for usability. The API still has to check the authenticated user against each requested object and avoid leaking private records.

## Revision

Put durable layout above the changing outlet. Validate route parameters, distinguish missing data from unknown paths and test Back with an edited sibling field.
