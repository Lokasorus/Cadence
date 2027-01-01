{"id": "mern-audit", "p": "mern", "g": "MERN full stack", "module": "Identity and production backend", "title": "Audit events and privacy", "level": "Intermediate", "tags": ["Explain an edit without recording the private note", "Identity and production backend"], "prerequisites": "Structured objects, service boundaries and ownership", "related": ["mern-authorization", "mern-problem"], "sources": {"Logging - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html", "Authorization - OWASP Cheat Sheet Series": "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html"}, "date": "2027-01-01"}

## Explain an edit without recording the private note

A learner asks why a note disappeared from the active list. A debugging log says only request completed. Another proposal records every request body, which would create a second copy of the learner's private writing. Start with the question the team must answer. Who attempted which action on which object, when, and with what outcome?

An audit event is a deliberately selected record of a consequential action. A trace identifier relates events from one operation. A subject identifier relates actions to an account. Even opaque identifiers can be personal data when they can be linked back to someone. Choose a retention period and access policy appropriate to the purpose. This exercise uses only synthetic IDs and a private in-memory sink.

## Construct from an allowlist

A denylist that removes one known field can miss a newly added nested note or header. Construct a fresh event from known fields, restrict actions and outcomes to a defined vocabulary and validate simple identifier shapes. A controlled clock makes the records reproducible. The diagram follows two requests with different outcomes through the same event constructor.

```dot
"Allowed edit" -> "Event constructor" [label="actor and target"]
"Denied edit" -> "Event constructor" [label="same fields"]
"Event constructor" -> "Audit sink" [label="approved fields"]
"Private body" -> "Omitted" [label="no mapping"]
"Audit sink" -> "Review" [label="trace id"]
```

## Worked example

Synthetic learner U7 edits N3 successfully. An attempt to archive N8 is denied. The second event must still exist so an authorized reviewer can distinguish refusal from successful deletion. A third input contains an invalid trace identifier and is rejected before writing. Search the serialized events for the synthetic note text and an unrelated contact field. Both must be absent.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";

function auditSink(clock) {
  const lines = [];
  function record(input) {
    const {trace,actor,target,action,outcome} = input;
    for (const id of [trace,actor,target]) {
      if (typeof id !== "string" || !/^[A-Z]\d{1,8}$/.test(id))
        throw Error("invalid id");
    }
    if (!["edit","archive"].includes(action) ||
        !["allowed","denied"].includes(outcome)) throw Error("invalid event");
    const at = new Date(clock()).toISOString();
    lines.push(JSON.stringify({at,trace,actor,target,action,outcome}));
  }
  return {record,read:() => lines.map(line => JSON.parse(line))};
}
const sink = auditSink(() => Date.UTC(2027,0,1,12));
const input = {actor:"U7",target:"N3",trace:"T1",action:"edit",
  outcome:"allowed",body:"private fixture",contact:"unused@example.invalid"};
sink.record(input);
sink.record({...input,target:"N8",trace:"T2",action:"archive",outcome:"denied"});
assert.throws(() => sink.record({...input,trace:"bad\nline"}),/invalid id/);
const events = sink.read();
assert.equal(events.length,2);
assert.doesNotMatch(JSON.stringify(events),/private fixture|example.invalid/);
assert.deepEqual(Object.keys(events[0]),["at","trace","actor","target","action","outcome"]);
for (const e of events) console.log(e.trace,e.target,e.action,e.outcome);
```

```text
T1 N3 edit allowed
T2 N8 archive denied
```

## Reading the result

The allowed keys assertion detects a future accidental addition even when the sample field happens to be empty. The reader returns newly parsed objects so changing one observation does not rewrite the stored lines. That is a convenience for this fixture and gives no durable protection from someone with process access.

A real sink should restrict readers and writers, coordinate event durability with the business operation, monitor dropped events and enforce deletion schedules. Decide what happens if recording fails. Some operations need to stop, while others can use a durable outbox. Avoid placing request content in an exception log as a side channel around the selected event shape.

## Interview questions

### Why record unsuccessful actions?

A denial explains why a requested change did not occur. Record enough to diagnose it without exposing sensitive object details to unauthorized readers. Separate expected refusals from infrastructure failures.

### Is removing names sufficient for anonymity?

Stable IDs and timestamps can still link records to identifiable people. Minimize data, restrict access and evaluate whether aggregated metrics meet the actual need instead.

### How can the audit avoid claiming success for a rolled-back edit?

Write the event or outbox record in the same transaction as the committed change. Distinguish an attempt from a committed result and deduplicate later delivery using a stable event ID.

## Revision

Design the event around a review question. Select fields explicitly, validate lengths and categories and test that private inputs never enter the sink. Plan durability and retention separately.
