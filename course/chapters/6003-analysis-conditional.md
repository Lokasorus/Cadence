{"id": "analysis-conditional", "p": "analysis", "g": "Data analysis", "module": "Excel and Google Sheets", "title": "Conditional formulas and error handling", "level": "Beginner", "tags": ["Distinguish a short session from an unusable measurement", "Excel and Google Sheets"], "prerequisites": "Cell types and absolute references", "related": ["analysis-imports", "analysis-anchors", "analysis-missing"], "sources": {"IF function | Microsoft Support": "https://support.microsoft.com/en-us/office/if-function-69aed7c9-4e8a-4755-a9bc-aa8bbff73be2", "Google Sheets function list - Google Docs Editors Help": "https://support.google.com/docs/table/25273?hl=en", "IFNA function - Google Docs Editors Help": "https://support.google.com/docs/answer/9365944?hl=en"}, "date": "2027-01-01", "project": true}

## Distinguish a short session from an unusable measurement

The activity report uses a flag for every duration at or above five minutes. A teammate wraps the calculation in an error handler that returns zero. The dashboard stays green even when a source formula breaks. The zero now means either a short observation or a failed calculation. A reader cannot tell whether to contact learners or fix the import.

Use a small set of named outcomes before aggregating. A missing timer needs investigation. A text token needs parsing. A negative duration, noninteger or value above the client limit violates the domain. Only a valid measurement can be classified against the engagement threshold. A source formula error should remain visible until it has an explanation.

## Arrange tests in dependency order

Run the included Python lab first. Import `activity.csv` into a new sheet named Activity, starting at A1. Use comma separation, keep A through D as text and parse E and F as whole numbers. The header is `eid,sid,uid,started,week,seconds`. There are sixteen data rows ending at row 17. Use English function names and comma argument separators in Excel for Microsoft 365 or Google Sheets. The Python code calculates the controls independently.

Put 300 in J2 and label J1 Minimum seconds. Put Classification in G1. Enter the following formula in G2 and fill down through G17.

`=IF(F2="","missing",IF(NOT(ISNUMBER(F2)),"type",IF(OR(F2<0,F2>7200,F2<>INT(F2)),"range",IF(F2>=$J$2,"qualifies","short"))))`

A formula can return empty text without producing an empty cell. The first test treats both that result and a blank as missing. The type test prevents a text comparison from masquerading as a threshold decision. The diagram follows accepted numeric values toward the last branch.

```dot
"Timer" -> "Missing" [label="empty"]
"Timer" -> "Number check" [label="present"]
"Number check" -> "Type error" [label="text"]
"Number check" -> "Domain" [label="numeric"]
"Domain" -> "Range error" [label="invalid"]
"Domain" -> "Compare to J2" [label="valid"]
```

## Worked example

F17 is 299. The blank check fails, the type check accepts it and all three range conditions are false. The last test returns short. F3 holds 300 and qualifies because the rule is inclusive. Put `=COUNTIF(G2:G17,"qualifies")` in J4 and expect twelve. Count short in J5 using the same pattern and expect four.

In scratch rows F18:F22 try an empty cell, numeric zero, text 300 entered with an apostrophe, 7200 and 7201. Extend the formula through G22. The labels should be missing, short, type, qualifies and range. Enter `=1/0` in F23 and copy the rule down. A division error should remain visible. Repair the upstream calculation before including that row.

## Implementation

Save the listed files together in a new directory. For a source checkout copy the contents of `course/examples/analysis-conditional` and add `study.py`, `clean.py`, `activity.py` from `course/examples/_shared`. No packages are required. This writes seven CSV files into the fresh lab directory, replacing files with those names. Run `python check.py` with Python 3.12. Discard the lab copy when finished.

@@project

```text
[('qualifies', 12), ('short', 4)]
None missing
0 short
'300' type
7200 qualifies
7201 range
299.5 range
invalid minimum
```

## Reading the result

Apply whole-number validation from 0 through 7200 to J2 and keep a separate control for its presence. A pasted blank threshold can otherwise turn a zero into a success. Keep counts of invalid rows alongside any ratio. If a population is empty, use a denominator test such as `=IF(J4+J5=0,"undefined",J4/(J4+J5))` and label the rate as the share of valid events.

When a lookup is explicitly allowed to miss, a narrow IFNA fallback can describe that case. An all-purpose IFERROR can also hide broken references or invalid arithmetic.

## Interview questions

### Why test for blank before comparing with zero?

An empty reference can behave like zero in numeric expressions. If zero is measured, keep it as a valid short event and test it separately.

### How do you reduce the complexity of the nested formula?

Split quality status and eligibility into adjacent columns. When policy changes, update only the eligibility rule and regression-test the quality categories.

### What if an import starts returning numeric strings?

Profile the tokens, validate the unit and locale and parse them in a staging column. Do not coerce arbitrary text within the final KPI where errors become difficult to count.

## Revision

Classify missing, type and domain failures before eligibility. Validate parameters. Keep unexpected formula errors visible and label the ratio population.
