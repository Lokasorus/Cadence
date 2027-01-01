# Synthetic activity and business extracts · v1

Run study.extract() for learning data and business.business() for operations. No production identifiers. All ID fields are nonempty text. A date uses YYYY-MM-DD in UTC and an instant uses an ISO timestamp ending in Z. The extract covers [2026-05-04, 2026-05-25) UTC. Times and amounts are fabricated. Unmarked fields are required. Row order is delivery order only in events.

|Table and grain|Key|Fields and constraints|Owner in this exercise|
|---|---|---|---|
|learners, registration|uid|joined date, device at signup (mobile or desktop)|Accounts|
|sessions, opening|sid|uid references learners, started instant on or after signup date|Study client|
|events, delivery|position within extract|eid is logical ID, sid references sessions, kind is study or open, seconds is an integer 0–7200 or null when unknown. An open carries 0.|Telemetry|
|tasks, assignment|tid|uid references learners, title text, done integer 0 or 1 at extract close|Planner|
|experiments, assignment|uid references learners|arm A or B from seed 42 shuffled balanced list in registration order, assigned date. No exposure log.|Experiments|
|sales, order|order_id|customer is a synthetic account key, sold date, gross_cents before refunds, cost_cents direct cost retained after refund|Sales|
|refunds, successful credit|refund_id|order_id references sales, refunded date, cents positive. Multiple credits allowed up to order gross.|Finance|
|support, ticket|ticket|customer uses sales namespace, opened date, wait_min and handle_min integer minutes, both null for unfinished K6|Support|

All currency amounts are integer USD cents. Customer and learner namespaces are unrelated. Refund dates support cash timing, order dates support restated sales as of extraction. Costs omit overhead. Ticket minutes are elapsed, with no overlap information.

## Independent onboarding pilot

`trial.trial(seed=42)` builds 4,000 fictional, distinct account IDs (uid). Arm A is a checklist and B a guided experience. Both arms have seven complete days of observation from assignment, measured in UTC. Binary activated means at least one accepted five-minute study event. Binary error means at least one onboarding error. Outcomes can overlap. Group sizes and success counts are deliberately fixed. No row-level links to the learning or operations extracts exist.

## Rules for weekly active learners

Count distinct uid each Monday UTC week with at least one accepted study event lasting 300–7200 seconds. Allocate the entire event to session start. Collapse identical retries by eid, halt on conflicting payload. Separate other kinds, orphans, missing and range exceptions. Preserve 0–299 seconds for duration summaries. Weeks 1–3 have 3, 4 and 2 observed actives. Absence of a record cannot establish inactivity without a coverage check.

The second E01 is a retry, E10 is unknown, E16 is above range, E19 is an opening and E20 has no session. No later observations are available for the last signup cohort. Use clean.clean(data) for enriched study rows with uid, started and week (1-based) and an exception ledger. The inputs are intentionally small and unsuitable for population inference.
