{"id": "analysis-lookup", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "Lookup joins with XLOOKUP", "level": "Intermediate", "tags": ["Attach a signup device without guessing between two matches", "Excel and Google Sheets"], "prerequisites": "Keys, exact matches and filled formulas", "related": ["analysis-grain", "analysis-conditional", "analysis-imports"], "sources": {"XLOOKUP function | Microsoft Support": "https://support.microsoft.com/en-us/office/xlookup-function-b7fd680e-6d10-43e6-84f9-88eae8bf5929", "XLOOKUP function - Google Docs Editors Help": "https://support.google.com/docs/answer/12405947?hl=en", "Google Sheets function list - Google Docs Editors Help": "https://support.google.com/docs/table/25273?hl=en"}, "date": "2027-01-01", "project": true}

## Attach a signup device without guessing between two matches

The team wants to compare activity by signup device. The activity export contains learner IDs but no devices. Copying names from the registration file by row position works only until the files have different orders. One learner can appear on several activity rows. The two tables need a key-based lookup.

XLOOKUP searches a key range and retrieves the corresponding entry from a result range. An exact match can still be ambiguous if a key occurs twice. An ordinary first-match lookup can return a plausible value even when the registration file is inconsistent. Check the number of matches before trusting the returned attribute.

## Prepare the lookup table

Run the included Python lab first. Import `activity.csv` into a new sheet named Activity, starting at A1. Use comma separation, keep A through D as text and parse E and F as whole numbers. The header is `eid,sid,uid,started,week,seconds`. There are sixteen data rows ending at row 17. Use English function names and comma argument separators in Excel for Microsoft 365 or Google Sheets. The Python code calculates the controls independently.

Import `learners.csv` into a second sheet named Learners with uid, joined and device in A1:C1 and six records in rows 2 through 7. Reserve row 8 for a test. Keep the ID columns as text. In Activity put Matches in G1 and Signup device in H1. Fill both formulas from row 2 to row 17.

- G2 counts matches with `=COUNTIF(Learners!$A$2:$A$8,C2)`.
- H2 retrieves the device with `=IF(G2>1,"duplicate",XLOOKUP(C2,Learners!$A$2:$A$8,Learners!$C$2:$C$8,"unmatched",0))`.

The zero requests an exact match. The diagram traces an ordinary match and an ambiguous match through the count gate. The source contract also requires device to be mobile or desktop. Validate that separately if nulls are possible.

```dot
"L2" -> "Count key" [label="registration IDs"]
"Count key" -> "Unmatched" [label="0"]
"Count key" -> "Desktop" [label="1 exact match"]
"Count key" -> "Duplicate" [label="2 or more"]
```

## Worked example

E03 appears on Activity row 4. C4 is L2, which occurs once at Learners A3. Its paired C3 value is desktop. E06 also belongs to L2, so H7 should show desktop too. These are two event rows for a single person. A count of desktop rows measures events associated with that registration device.

In Learners A8:C8 add L2, 2026-05-04 and mobile. The original registration still wins a simple first-match lookup. With the count guard, both activity rows show duplicate. Clear row 8, replace C4 temporarily with L9 and check for unmatched. Restore L2 before reporting.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-lookup` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[('desktop', 6), ('mobile', 10)]
duplicate unmatched
```

## Reading the result

The enriched file retains sixteen observations. The lookup has attached the device recorded at signup. A learner could later open a lesson on another device. A request about session hardware requires a session-level device field.

IDs here are normalized uppercase strings without wildcard characters. If the source allows case-sensitive IDs or literal asterisks, COUNTIF criteria and lookup semantics need additional care. Validate and normalize keys at ingestion according to the producer's contract.

## Interview questions

### Why supply the missing-value argument?

It distinguishes a missing learner from a genuine device value. If unmatched rows are forbidden, stop refresh when any such label appears.

### How does sorting affect the calculation?

Sorting the entire registration table keeps paired fields aligned. Sorting just the device column breaks ownership even if every key count still equals one. Check known pairs.

### How would you handle device history?

Define effective start and end instants, join by learner and session time, and assert exactly one applicable interval. A single lookup by learner loses that time dependence.

## Revision

Count matches before retrieval. Preserve dimensions at their actual grain. Test duplicate, missing and reordered keys.
