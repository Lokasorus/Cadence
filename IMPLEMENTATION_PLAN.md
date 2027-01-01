# Cadence study library

Base 52c1161. Read MODEL_HANDOFF.md, HANDOFF.md and SETUP.md before development. The original five tracks and 679 articles are implemented. The approved four-track SDE expansion is underway. Follow SDE_EXPANSION_PROMPT.md and the generated inventory. The design below records the scope of the rewrite. See NEXT_TASKS.md for remaining device checks.

1. Retain the Java host, native Device storage, navigation and sync. Replace Workshop and System lab routes, including Study map links. Keep 1.5 readings and licensed material accessible as an archive. Never overwrite a historical completion to infer a new one.
2. Compile original Markdown to a local asset. Validate references, section structure, code languages, duplicate IDs and cross-links. Render a searchable index, responsive outline, reading position, bookmarks, notes, revision, interview and print views.
3. Write chapters by subject, with a first end-to-end chapter for each path to verify that diagrams, code, SQL, math and design trade-offs fit the same reader. Use CURRICULUM.md for the full topic order. Confirm sources and run examples before marking content verified.
4. Check mobile, tablet and desktop, data restoration, native build and regression tests. Record limitations in VALIDATION_REPORT.md.

## Reader design

Reuse DM for text, platform monospace for code and the four current themes. Iris uses #f5f6fc background, #fff paper, #212342 text, #646985 secondary text and #6646e9 accents.

Wide:  [app] [subject / chapters] [article, 68 characters per line] [outline]
Phone: [index | outline | save] above a single column

A persistent third rail on tablets would squeeze runnable examples. Collapse the outline first, then the chapter list. Keep illustrations tied to specific problems and reserve color for the active location and meaningful annotations.
