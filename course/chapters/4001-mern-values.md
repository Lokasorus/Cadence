{"id": "mern-values", "p": "mern", "g": "MERN full stack", "module": "JavaScript fundamentals", "title": "Values types and coercion", "level": "Beginner", "tags": ["Protect a running total from accidental string concatenation", "JavaScript fundamentals"], "prerequisites": "Form fields and arithmetic", "related": ["mern-forms", "mern-page"], "sources": {"JavaScript data types and data structures - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Data_structures", "Number - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Number", "Equality comparisons and sameness - JavaScript | MDN": "https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Equality_comparisons_and_sameness"}, "date": "2027-01-01"}

## Protect a running total from accidental string concatenation

A planner imports two session lengths from a CSV file. The first row contains 15 and the second contains 30. The preview shows 1530 minutes. Both values looked numeric in the file, but parsing produced strings. The plus operator can concatenate strings as well as add numbers.

A value has a type at runtime. A binding can refer to a different type later. JavaScript has primitive values such as strings, numbers, booleans, null and undefined, as well as objects. Converting a value from one type to another is coercion. Some expressions perform it implicitly. At an input boundary an explicit conversion lets the program control which representations count as meaningful.

## Specify the input grammar

Number converts a whitespace-only string to zero and accepts forms such as scientific notation. Parsing a numeric prefix with parseInt can accept a value like 15min. Neither policy matches a form that asks for one to three decimal digits. Validate the representation before conversion, then validate the range.

Strict equality compares without converting the operands. It is useful after normalization. A strict comparison alone cannot convert valid incoming text into a numeric duration. Reject an invalid value with a specific reason so the user knows whether to edit the format or the amount.

```dot
"CSV field" -> "check string"
"check string" -> "trim and match digits"
"trim and match digits" -> "convert once"
"convert once" -> "range check"
"range check" -> "numeric sum"
```

## Worked example

The import accepts leading zeros and surrounding whitespace. It rejects fractional notation and units. Zero is a syntactically valid integer outside the business range. A missing field is a different error. Trace the accumulator from zero to fifteen and then forty-five.

## Implementation

Save as `demo.mjs`. Run `node demo.mjs` with Node.js 26.

```javascript
import assert from "node:assert/strict";

function minutes(raw) {
  if (typeof raw !== "string") throw TypeError("missing text");
  const value = raw.trim();
  if (!/^[0-9]{1,3}$/.test(value)) throw Error("format");
  const n = Number(value);
  if (n < 1 || n > 120) throw RangeError("range");
  return n;
}

const fields = ["15", "30"];
console.log(fields[0] + fields[1]);
const total = fields.reduce((sum, raw) => sum + minutes(raw), 0);
assert.equal(total, 45);
assert.equal(minutes(" 007 "), 7);
assert.equal(minutes("120"), 120);
console.log(total);
for (const v of [" ", "15min", "0", "121", null]) {
  assert.throws(() => minutes(v));
  try { minutes(v); } catch (error) { console.log(error.message); }
}
```

```text
1530
45
format
format
range
range
missing text
```

## Reading the result

The first output reproduces the original failure. Once values enter the sum as numbers the operation is unambiguous. An empty string cannot quietly create a zero-duration entry. A real importer should retain row numbers and collect diagnostics before allowing a partial import.

Validating text costs time proportional to the field length. The running total uses constant extra space. Keep identifiers such as course codes as strings when leading zeros carry meaning. For much larger integer domains also check safe integer bounds before arithmetic. A quantity representing fractional currency needs a separate precision policy.

## Interview questions

### Why does subtraction sometimes appear to fix the issue?

Numeric subtraction coerces ordinary numeric text. Relying on that behavior conceals empty input and makes addition behave inconsistently.

### Why use Number.isFinite after converting a decimal field?

It rejects infinities and NaN without doing another implicit conversion. You still need an explicit policy for empty text and accepted notation.

### How would an API accepting JSON numbers change the parser?

Require numeric input and check Number.isInteger plus the range. Keep the CSV grammar in the importer so two transports can share one domain rule.

## Revision

Define the representation before conversion. Validate the numeric domain separately and keep mixed types outside the accumulator.
