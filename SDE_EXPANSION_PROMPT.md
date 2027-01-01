# Cadence expansion · implementation prompt

Copy this whole file into a coding model with access to the [Cadence study branch](https://github.com/Lokasorus/Cadence/tree/feature/study-library), or attach it with `MODEL_HANDOFF.md` and the source ZIP. In a repository-aware session the short instruction below is sufficient.

> Implement the Cadence expansion defined in `SDE_EXPANSION_PROMPT.md`. Read the current handoff, check the actual source and resume from the first unfinished topic. Work through the full curriculum in substantial verified batches. Update the handoff as you go. Keep web publication paused.

## Assignment for the implementing model

Act as a senior full-stack engineer, platform engineer, data analyst, product mentor and technical editor. Extend the existing Cadence Android study library with four new sections for an undergraduate preparing for internships, software engineering interviews and practical projects. Teach each subject from first principles to independent application. Write for a learner who can program but may never have deployed an application, analyzed a cohort or defended a product decision.

The baseline at `c330c79` has 679 implemented chapters in 38 modules and 354 separate archive readings. The proposed extension adds 300 chapters in 30 modules. If this baseline is unchanged, completion means 979 implemented chapters across 68 modules, plus the preserved archive. Recompute totals from the checkout. Never mark a lesson complete because it appears in this prompt.

| Section | Modules | New chapters | Required outcome |
|---|---:|---:|---|
| MERN full stack | 12 | 120 | Build, test and explain a React client, Node.js and Express API, and MongoDB persistence |
| DevOps and testing | 8 | 80 | Package the app, run integration tests, automate CI/CD, roll out a release and recover from failure |
| Data analysis | 8 | 80 | Take messy data through SQL, spreadsheets, Python, statistics and BI to a defensible decision |
| Product management | 2 | 20 | Turn a user problem into a scoped proposal, acceptance criteria, metrics and a launch decision |

## Start in the real project

1. Read `MODEL_HANDOFF.md`, `HANDOFF.md`, `SETUP.md`, `IMPLEMENTATION_PLAN.md`, `VALIDATION_REPORT.md`, `NEXT_TASKS.md` and the generated inventory. Check `git status -sb`, branch, remote and current revision. Fetch the feature branch when available. Preserve other sessions' changes. Work on `feature/study-library` and leave `main`, production keys, real user records and external accounts untouched.
2. Inspect at least one existing article in each of CS core, HLD, Generative AI and Agentic AI. Read the full Local caching, Agent platform and Read-only SQL articles to understand the expected depth. Identify related existing fundamentals and link to them. Teach the applied skill in the new article. For example, the analytics joins lesson should debug an inflated revenue total using transaction grain.
3. Add the four sections to the existing study navigation and Study map. Keep frontend and backend easy to find within MERN. Preserve the current design, phone and tablet layouts, themes, independent reading, cross-subject search, filtering, outline, resume, notes, bookmarks, completion, related chapters, code copy, revision, interview and print views. Preserve the video tracker, archive, planner, profiles, bookshelf and journal merge behavior. Learners must be able to open any chapter without a quiz, slider, puzzle or prerequisite lock.
4. Inspect `course/plan.txt`, `course/locate.cjs`, `course/inventory.cjs`, `course/build.cjs` and `app/src/main/assets/`, especially `app.js`, `pulse.js`, `index.html`, `workshop.js` and `workshop.css`. Check native asset allowlists if adding files. Register new routes and explicit track and module mappings consistently in the compiler, reader, search, navigation and tests. Add cases for duplicate titles across modules and tracks. Reuse the Android application and its offline reader.
5. Read the four fenced topic lists below. Each line uses the existing plan syntax. Reconcile by exact track, module and title. Add missing rows once, keep the old order stable and inspect any conflicts. Use permanent lowercase IDs with distinct prefixes such as `mern-`, `devops-`, `analysis-` and `product-`. Keep all 679 existing IDs and journal keys unchanged. The editable source is `course/chapters/*.md`. Rebuild generated files through the compiler.
6. Make the first complete slice cover the first MERN module, its navigation and working tests. Continue through the remaining modules in order. Use a module as a normal delivery unit, with smaller internal checkpoints for difficult projects. Do not end the assignment at a plan, a sample chapter, a UI shell or a fixed batch size. If a prerequisite is unavailable, record the precise limitation and continue independent work.

## What every chapter must teach

Open with a specific problem and explain why a learner would encounter it. Define technical vocabulary before using it. State the assumptions and prerequisites. Start with the simplest plausible solution, show a failure or limitation with real inputs, then derive the design that addresses it. Explain why the result follows, which state changes and what remains invariant.

Follow the first-line JSON metadata contract in the checkout. Include a stable ID, route, track, module, exact title, difficulty, meaningful tags, prerequisite text, related IDs, checked HTTPS references and actual review date. Preserve the required Markdown headings `## Worked example`, `## Implementation`, `## Interview questions` and `## Revision`. Add descriptive headings where the mechanism, troubleshooting or trade-offs deserve a separate explanation.

- Give every chapter a specific rendered Graphviz DOT diagram. Trace a request, component update, pipeline, table relationship, experiment or product decision. Label what moves between nodes and explain the diagram in the text. Add a second diagram where a failure or redesign benefits from comparison. Inspect the result at phone width.
- Use a fully worked example with named inputs, intermediate values, a hand trace and a final outcome. Use rendered math for formulas. Explain units, denominators, rounding, missing data and the limits of any estimate.
- Supply the entire runnable implementation or complete practical artifact. Include file paths, runtime and dependency versions, setup, sample inputs, commands, expected output, verification and cleanup. Explain important lines and decisions. Include a normal case, an edge case and a realistic failure with diagnostic evidence and correction. Avoid ellipses, invented output, hidden services and missing files.
- Discuss realistic trade-offs, alternatives and common mistakes. Choose relevant measures such as execution time, extra space, network round trips, query cost, accessibility, reliability, deployment risk, data quality or business impact.
- Include at least three answered interview questions of increasing difficulty. Provide a concise interview answer, the reasoning behind it and a follow-up that changes an assumption. Include coding, debugging, SQL, incident or product scenarios as appropriate. End with concise revision points a learner can use independently.
- Write original explanations and code. Verify the claims against primary sources, check version-sensitive behavior in the pinned release and link the exact reference pages through the metadata. Use GeeksforGeeks and InterviewBit for additional fundamentals and interview framing where useful. Never invent a citation, copy an article or present a generated demonstration as a real production result.

## Make the examples genuinely runnable

The baseline compiler recognizes Python, C++, Java and SQL as executable blocks. `tests/chapters.py` currently compares each executable block against a final text block. Extend the compiler, highlighting and harness before introducing new kinds of examples. Keep the original checks intact. Separate executable entry points, supporting files, illustrative fragments and expected outputs explicitly. A browser-only JSX component needs a mounting point, dependencies and a tested interaction. A YAML file needs a parser and a relevant validation or execution path.

For multi-file work use a consistent local directory such as `course/examples/<chapter-id>/` with a manifest, entry point, pinned dependencies, fixtures and checks. Render the complete required source in the chapter from the same files used by the tests. Let learners copy each file and reconstruct the project while offline. Use a small local fixture and a clean temporary workspace. Keep Node modules, build caches, credentials and real personal data out of Git and the APK. Ship the learning material without embedding server runtimes in the reader.

Keep a meaningful executable calculation or check even for noncoding chapters. A product decision can include a complete PRD excerpt and a tested impact model. A spreadsheet can include formulas, a sample grid and an independently calculated expected result. A cluster lesson can include a real manifest and local deployment commands. A parser check establishes syntax only. Distinguish files rendered, tests passed, local services exercised and integrations still unverified. Never substitute a print statement or unrelated Python toy for the technology being taught.

## Track-specific instructions

### MERN full stack

Teach HTML, CSS, browser JavaScript and TypeScript before React. Show state transitions, rendering, accessibility, responsive layouts, form behavior and browser network activity. For backend work trace the request through middleware, validation, authentication, authorization, service, repository, database and response. Include sample HTTP requests, response bodies, indexes, error behavior and concurrent updates. Use maintained libraries for identity and password handling. Keep server credentials outside frontend bundles.

Carry one synthetic study planner from a searchable frontend to a database-backed MERN application. Keep each lesson independently runnable with a supplied starting fixture. The final app must support sign-in with test accounts, personal workspaces, task creation and edits, search, sorting, pagination, validation, empty states, conflict handling, tests and a local startup guide. Include a test that two users cannot see each other's notes. Include a booking race with one remaining slot and verify that exactly one reservation succeeds.

Consult MDN, WHATWG, W3C accessibility guidance, React, TypeScript, Node.js, Express, MongoDB, Mongoose and the selected test tools' documentation.

### DevOps and testing

Use the same planner as the deployment target. Show the repository tree, commands, Dockerfiles, Compose configuration, workflow files, manifests, health endpoints, environment variable names, logs and teardown steps. Explain the path from a commit through tests, image build, staging, promotion, monitoring and rollback. Cover CI and continuous delivery separately from automatic deployment.

Build a deterministic integration suite with disposable dependencies, fixture seeding, migration checks, database cleanup, API contract coverage, browser journeys and a controlled service outage. Show the difference between a mocked service and a real disposable instance. Include failures such as an unavailable database, a readiness check that never passes and a release that must be rolled back. Explain the observed signal and safe recovery. Use a local cluster or disposable test namespace when available. No live cloud provisioning, unapproved publication or real infrastructure changes.

Consult Docker, Kubernetes, Helm, Terraform, GitHub Actions, Testcontainers, OpenTelemetry and the relevant database and test framework documentation.

### Data analysis

Start with a reproducible synthetic dataset of learners, sessions, tasks, events and experiments, plus small business datasets for sales, returns and support. Provide a schema, data dictionary, seed, date range, currency and timezone assumptions. Include duplicates, missing days, repeated customers, partial refunds and incomplete cohorts. Show raw rows, transformations, intermediate tables, visualizations and a concise stakeholder conclusion.

Carry one metric through spreadsheets, SQL and pandas. Reconcile results on the same fixture. Include real cell formulas and ranges, SQL dialect and expected rows, executable Python, named BI measures, filter rules and dashboard construction steps. For BI products without a local runtime provide a reproducible build guide and verified underlying aggregates. Identify which desktop interactions were actually tested. Explain why a cohort denominator, join grain or time window changes the conclusion.

Consult official Excel and Google Sheets documentation, PostgreSQL or SQLite, pandas, NumPy, SciPy, Matplotlib, Microsoft Learn for Power BI and DAX, Tableau Help and credible statistical references.

### Product management for SDEs

Keep this section compact and practical. Use one hypothetical Cadence problem throughout, such as learners struggling to resume a long lesson. Provide a discovery script, clearly labeled synthetic findings, alternative explanations, a quantified opportunity, a prioritization table, a one-page PRD, non-goals, acceptance criteria, event definitions, a staged release and a decision memo. Distinguish assumptions from evidence. Include a case where the correct decision is to defer a feature.

Tie decisions to engineering effort, failure modes, privacy and measurable outcomes. Define a primary metric, denominator, evaluation window and guardrails. Demonstrate a sensitivity analysis where a change to a key assumption changes priority. Do not modify the actual product or enable tracking to illustrate a lesson. Consult original prioritization frameworks, public product handbooks, analytics documentation and published experimentation guides.

## Ordered curriculum

Each line below defines a module of ten independent chapters. Use the titles in order. The lists are a proposed extension until implementation starts.

### MERN full stack

```text
MERN full stack | Web and frontend foundations | From a URL to a rendered page;Semantic HTML and landmarks;Forms labels and native validation;Accessible keyboard navigation;CSS cascade and specificity;Box model and sizing;Flexbox layouts;Grid layouts;Responsive layouts and media queries;Build an accessible reading list
MERN full stack | JavaScript fundamentals | Values types and coercion;Scope hoisting and the temporal dead zone;Closures and private state;Functions callbacks and this;Prototypes and classes;Arrays objects and transformations;References and immutable updates;Maps sets and iteration;Modules and dependency boundaries;Build a task filtering engine
MERN full stack | Browser programming | Event loop tasks and microtasks;Promises and async control flow;DOM updates and event delegation;HTTP requests with Fetch;Cancellation timeouts and stale responses;Origins cookies and CORS;Storage lifecycle and IndexedDB;Rendering layout and paint;Profiling web performance;Build a searchable offline catalogue
MERN full stack | TypeScript and tooling | Type inference and annotations;Unions and narrowing;Interfaces and structural typing;Generic functions and constraints;Discriminated unions for UI state;Runtime validation of external data;Strict compiler settings;Package managers and lockfiles;Vite builds and environment variables;Build a typed API client
MERN full stack | React fundamentals | Components JSX and props;Rendering lists and stable keys;Events and state snapshots;Batching and functional updates;Controlled inputs and forms;State placement and derived data;Effects and cleanup;Refs and DOM integration;Custom hooks;Build a study timer with cleanup
MERN full stack | Advanced React | Reducers and context;Routing layouts and nested views;Search parameters and browser history;Server state and query caching;Optimistic updates and rollback;Complex forms and accessible errors;Error boundaries and loading states;Code splitting and lazy loading;Profiling memoization and large lists;Build a revision dashboard
MERN full stack | Node.js backend | Node runtime and module loading;Event loop and worker pool;Async error propagation;Files and paths;Buffers streams and backpressure;HTTP server lifecycle;Configuration and startup checks;Worker threads for CPU work;Graceful shutdown and cancellation;Build a streaming CSV importer
MERN full stack | Express and API design | Resources methods and status codes;Routes and middleware order;Request schemas and validation;Consistent error responses;Controllers services and repositories;Cursor pagination and sorting;Filtering and search endpoints;Idempotent writes and conditional updates;OpenAPI contracts and evolution;Build a versioned notes API
MERN full stack | MongoDB and Mongoose | BSON documents and identifiers;Modeling access patterns;Embedding versus references;Schema validation and migrations;Mongoose schemas and middleware;Atomic updates and concurrency;Compound indexes and explain plans;Aggregation pipelines;Sessions and transaction boundaries;Build a searchable notes repository
MERN full stack | Identity and production backend | Registration with established password libraries;Sign in and session lifecycle;Secure browser cookies and CSRF protection;Token lifetimes and revocation;Role and object authorization;Account recovery with a test mailer;Upload limits and object storage;Rate limits and quotas;Audit events and privacy;Build a protected workspace API
MERN full stack | Full stack integration | Connect React to Express;Share schemas across boundaries;Loading empty error and retry states;Server validation in client forms;Session restoration and logout;Cache invalidation after writes;Live updates with server sent events;Background jobs and notifications;Tracing requests across the stack;Build a collaborative task inbox
MERN full stack | MERN testing and projects | Unit testing domain logic;React component and accessibility tests;API tests with Supertest;MongoDB integration tests;Consumer and provider contract tests;Playwright user journeys;Concurrency regression tests;Build a booking app with conflict handling;Build an inventory and orders app;Ship a local study planner from UI to database
```

### DevOps and testing

```text
DevOps and testing | Systems for developers | Processes signals and exit status;Files ownership and permissions;Environment configuration;Shell quoting pipes and exit codes;Ports DNS and service discovery;HTTP reverse proxies and TLS termination;Resource usage and logs;Git branches merge and rebase;Release tags and versioning;Diagnose a local service startup failure
DevOps and testing | Docker | Images layers and containers;Dockerfile instructions and build context;Build cache and dependency layers;Multi-stage builds;Non-root execution and permissions;Ports and container networks;Volumes and persistent data;Health checks and shutdown;Compose for frontend API and database;Package the MERN planner with Docker
DevOps and testing | Integration testing | Unit integration contract and end-to-end boundaries;Test fixtures and deterministic clocks;Database isolation and cleanup;Containerized dependencies with Testcontainers;HTTP integration and mock servers;Queues workers and eventual consistency;Schema migrations and compatibility tests;Browser tests in CI;Flaky tests and parallel execution;Build a repeatable integration suite
DevOps and testing | Continuous integration | CI events and workflow triggers;Jobs steps and dependencies;Build matrices and runtime versions;Caching and artifact retention;Protected configuration and minimal permissions;Pull request quality checks;Test reports and failure diagnostics;Reproducible builds and artifact identity;Build and check a container image;Create a GitHub Actions pipeline for MERN
DevOps and testing | Kubernetes essentials | Cluster architecture and desired state;Pods and container lifecycle;Deployments and ReplicaSets;Labels selectors and namespaces;Services and cluster DNS;Ingress and Gateway concepts;ConfigMaps and secret references;Startup readiness and liveness probes;Resource requests and limits;Run a local cluster deployment
DevOps and testing | Kubernetes operations | Persistent storage and claims;StatefulSets and stable identity;Jobs CronJobs and retry policies;Service accounts and scoped access;Network policies and service boundaries;Autoscaling and metrics;Scheduling affinity and disruption budgets;Rolling updates and rollback;Helm and Kustomize trade-offs;Diagnose a failed rollout
DevOps and testing | Continuous delivery and infrastructure | Delivery versus deployment;Environment promotion and gates;Artifact registries and immutable versions;Infrastructure as code with Terraform;State review and drift detection;GitOps reconciliation;Compatible database changes;Blue green deployments;Canary analysis and rollback criteria;Design a release pipeline with recovery
DevOps and testing | Operations and reliability | Structured logs and correlation IDs;Metrics and percentiles;Distributed traces with OpenTelemetry;Service indicators and objectives;Error budgets and actionable alerts;Load tests and bottleneck analysis;Backups and restore drills;Incident response and postmortems;Capacity planning and cloud cost;Rehearse a planner outage and recovery
```

### Data analysis

```text
Data analysis | Analytical thinking | From a business question to a decision;Metric definitions and denominators;Table grain and primary keys;Event schemas and data dictionaries;Sampling and selection bias;Missing values and duplicates;Outliers and measurement errors;Time zones and reporting windows;Data quality checks and reconciliation;Audit a synthetic study activity dataset
Data analysis | Excel and Google Sheets | Clean imports and explicit data types;Relative absolute and mixed references;Conditional formulas and error handling;SUMIFS and COUNTIFS;Lookup joins with XLOOKUP;Text date and time transformations;Dynamic arrays and filtering;Pivot tables and calculated fields;Chart choice and misleading scales;Build a refreshable weekly KPI workbook
Data analysis | SQL for analysts | Query order and filtering;Safe aggregation and distinct counts;Joins without double counting;Anti joins and missing activity;CTEs and staged transformations;Window partitions and ranking;LAG LEAD and rolling windows;Date spines and zero activity days;Query plans for analytical workloads;Build a reusable weekly reporting query
Data analysis | Python for analysts | Notebooks scripts and reproducibility;NumPy arrays and vectorization;Loading CSV JSON and Parquet;Pandas indexing and data types;Missing data and nullable columns;Merge cardinality and validation;Grouping and reshaping;Time series and resampling;Plotting with Matplotlib and Seaborn;Build an automated data cleaning report
Data analysis | Statistics and experiments | Mean median spread and percentiles;Probability distributions and sampling;Standard error and confidence intervals;Hypothesis tests and interpretation;Effect sizes and practical significance;Power and minimum detectable effects;Randomization and sample ratio checks;Multiple testing and early stopping;Correlation regression and confounding;Analyze a controlled onboarding experiment
Data analysis | Business intelligence | Facts dimensions and star schemas;Calendar tables and relationships;Power Query transformations;DAX measures and calculated columns;Filter context and evaluation context;Power BI drilldown and interactions;Tableau dimensions measures and filters;Dashboard layout accessibility and labels;Refresh checks and row-level visibility;Build an executive activity dashboard
Data analysis | Product and business metrics | Active users and engagement;Conversion funnels and drop-offs;Cohort retention and churn;Sessionization from events;Revenue margin and unit economics;Customer lifetime value assumptions;Acquisition and attribution limits;Segmentation and mix shifts;Seasonality trends and simple forecasts;Investigate a drop in weekly usage
Data analysis | Analytics portfolio | Write an analysis brief and acceptance checks;Build a reproducible extract and transform pipeline;Design source to dashboard reconciliation;Investigate a sales and returns dataset;Build a customer retention case study;Analyze an experiment with guardrails;Model a support queue and staffing demand;Present a dashboard to stakeholders;Practice a timed SQL and insights interview;Deliver a Cadence usage study with synthetic data
```

### Product management

```text
Product management | Product discovery and prioritization | Product thinking for software engineers;User segments and jobs to be done;Interview guides and unbiased discovery;From observations to problem statements;Competitor analysis and alternatives;Value propositions and product hypotheses;Opportunity sizing with assumptions;Prioritization with RICE and impact versus effort;MVP boundaries and explicit non-goals;Write a one-page study feature proposal
Product management | Delivery and product decisions | Write a product requirements document;User stories and acceptance criteria;Roadmaps dependencies and engineering trade-offs;North star metrics and guardrails;Event instrumentation and measurement plans;Experiment design and decision thresholds;Launch readiness and staged rollout;Investigate a metric regression;Run a stakeholder review and product retrospective;Defend a build revise or stop decision
```

## Batch verification and handoff

1. Run `node course/build.cjs` and `node tests/locate.cjs`. Verify the exact inventory, unique IDs, correct track assignments, valid references and chapter links. Review the generated changes. Check that existing chapters still resolve and that unimplemented topics have no empty reader pages.
2. Run the chapter harness, all new language-specific suites, representative user journeys and the documented regression tests. Add an explicit partial-coverage test for work in progress that checks the exact implemented subset, its ordering and the unchanged baseline. Preserve the complete-coverage assertion in `tests/curriculum.py` for release. Record actual commands, counts, failures and warnings in `VALIDATION_REPORT.md`.
3. Verify search, filters, saved notes, completion, resume, code copy, diagrams, formulas, themes, interview view and archive navigation at phone, tablet and desktop widths. Test offline startup, measure bundle size and check navigation speed as the library grows. Confirm that restarting preserves old journal records. Run both standard and side-by-side Android builds following `SETUP.md`, preview last. Inspect the APK identity, signature and packaged reader assets.
4. Update `MODEL_HANDOFF.md` after every batch. Preserve its generated checkpoint markers. Keep a separate section for the expansion showing implemented and verified counts per track, chapters newly completed, IDs, last tested revision, changed files, dependency versions, commands, limitations and the exact next unfinished module and chapter. Update `NEXT_TASKS.md`, `HANDOFF.md`, `CHANGELOG.md`, `README.md` and `SETUP.md` as appropriate. Regenerate `CONTENT_PROGRESS.md`, `CURRICULUM.md` and `SOURCES.md` through the build. Keep this prompt in the source bundle.
5. Commit only reviewed in-scope work and follow the authorized feature-branch workflow. Use `python course/handoff.py ../handoff-output` from a clean checkout with matching preview assets. Check the manifest, ZIP, APK and standalone brief against the same revision. Preserve the last verified package if a batch has not passed. Keep the separate hosted web update paused until the user explicitly resumes it.
6. At each handoff report the real implemented and verified totals, the next task, checks that could not run and working artifact links. At completion reconcile all chapters, diagrams, questions and executable examples against test logs. Report separately what ran locally, what was simulated and what still needs a physical device or external tool.

## First acceptance test

A returning learner with a saved Local caching note can open MERN full stack, find **From a URL to a rendered page**, follow the request and rendering diagram, inspect a complete local HTML example and observe the explained rendering result. They can save a note, open Interview questions, return to Local caching and find their original note intact after reopening Cadence. Repeat the same journey with a Docker integration failure, a SQL cohort calculation and a product launch decision as those tracks become available.
