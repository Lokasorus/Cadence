{"id": "analysis-schema", "p": "analysis", "g": "Data analysis", "module": "Analytical thinking", "title": "Event schemas and data dictionaries", "level": "Beginner", "tags": ["Catch a unit change before it reaches the activity chart", "Analytical thinking"], "prerequisites": "Python dictionaries and event identifiers", "related": ["analysis-grain", "analysis-decision"], "sources": {"JSON Schema - object": "https://json-schema.org/understanding-json-schema/reference/object", "Model for Tabular Data and Metadata on the Web": "https://www.w3.org/TR/tabular-data-model/", "The Government Data Quality Framework - GOV.UK": "https://www.gov.uk/government/publications/the-government-data-quality-framework/the-government-data-quality-framework", "json — JSON encoder and decoder — Python 3.12.16 documentation": "https://docs.python.org/3.12/library/json.html"}, "date": "2027-01-01", "project": true}

## Catch a unit change before it reaches the activity chart

A timer update starts sending milliseconds. A five-minute session used to arrive as 300 and now arrives as 300000. The field still contains an integer. A pipeline that checks only the type will accept both, and an analyst who divides every record by a thousand will corrupt earlier observations. We need a contract between the producer and the reader.

A schema specifies the shape of a message, including required keys, allowable types and constraints. A data dictionary adds operational meaning. It records how values were measured, who owns them, which time is authoritative and what absence means. Write the dictionary beside a valid example and a rejected one so two teams can test the same interpretation.

## Specify version one

The telemetry team owns one delivery per array position. `eid` is the stable logical event identifier retained on retries. `sid` identifies the opening whose UTC start assigns the activity to a reporting week. Both identifiers are nonempty strings. `kind` is either study or open. Study `seconds` counts focused whole seconds from zero through 7,200 or an explicit null when measurement failed. An opening carries zero. The telemetry contract requires the seconds key even when its value is unknown.

The diagram shows two gates. A payload can be valid on its own and still point to a missing session. Keep shape errors separate from relationship failures because the producer and the data import team need different evidence.

```dot
"Delivery" -> "Shape" [label="fields and types"]
"Shape" -> "Review" [label="E16 range"]
"Shape" -> "Session index" [label="valid structure"]
"Session index" -> "Review" [label="E20 unknown sid"]
"Session index" -> "Reconcile" [label="matched"]
```

## Worked example

Read `{"eid":"E02","sid":"S02","kind":"study","seconds":300}`. All four keys exist. The duration is an integer in range. S02 belongs to L1 and starts on May 4. Downstream the row can qualify for week one if its logical identifier has not already contributed.

Now change seconds to null. We can ingest evidence of the failed measurement without counting a qualifying study action. Remove the key altogether and the producer no longer follows version one. Finally try the Boolean true. Python considers a Boolean an instance of int, so a permissive integer check could accidentally store a one-second duration.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-schema` and add `study.py` from `course/examples/_shared`. No third-party packages are needed. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[('E16', 'duration'), ('E20', 'orphan')]
300 ok
None ok
0 ok
True duration
300000 duration
```

## Reading the result

The checker reports two issues before deduplication. E10 passes this stage because a null is a supported measurement state. Its missing value needs an explicit rule during analysis. Requiring exact keys makes accidental renames conspicuous but also breaks harmless extensions. For an independently deployed client, consider a versioned adapter that recognizes optional fields, preserves unknown metadata and rejects unsupported major versions.

A range check cannot catch every unit mistake. A one-second observation sent as 1000 milliseconds looks plausible. Add a producer test with a controlled clock and a versioned unit declaration before migrating any stored rows.

## Interview questions

### What belongs in the dictionary beyond types?

Specify unit, grain, owner, clock, key stability and missing states. If the team changes the timer to include pauses, version the definition even if the field name stays constant.

### Why accept a null and reject an absent key?

An explicit null communicates a known capture failure under this contract. A missing key can mean a broken export. If older producers omit it legitimately, translate those messages through an identified adapter.

### Could the reader divide every large number by a thousand?

A large value may also be a stuck timer. Use verified producer versions and replay known examples. Quarantine ambiguous observations and report how many decisions depend on them.

## Revision

Document field meaning and ownership. Enforce shape, domain and relationships separately. Preserve uncertainty and test migrations with known durations.
