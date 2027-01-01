{"id": "mern-cascade", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "CSS cascade and specificity", "level": "Beginner", "tags": ["Predict which rule colors a saved lesson", "Web and frontend foundations"], "prerequisites": "HTML classes and CSS selectors", "related": ["mern-page", "mern-keyboard"], "sources": {"Introduction to the CSS cascade - CSS | MDN": "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Introduction", "Specificity - CSS | MDN": "https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascade/Specificity"}, "date": "2027-01-01"}

## Predict which rule colors a saved lesson

A designer adds a green saved state to a lesson card. The element has the correct class, yet an old blue style wins. Moving the new rule to the bottom helps only when earlier comparisons in the cascade tie. Debugging by repeatedly adding selectors makes the next change harder to understand.

The cascade chooses a value for each property of each element. First discard rules that do not match the element or active conditions. Origin, importance and cascade layer precedence determine which declarations compete. Within a comparable group, specificity ranks selectors. Remaining ties can depend on scoping proximity and ultimately source order.

## Compare selectors as tuples

For ordinary selectors count IDs, class-like components and type-like components in separate columns. Compare left to right. A class and an attribute contribute to the middle column. A type or pseudo-element contributes to the last. Ten classes cannot carry into the ID column.

Normal author rules in later declared layers outrank normal rules in earlier ones. Normal unlayered author declarations also outrank normal layered declarations. Important declarations reverse the ordering of layers. Define layer order once and keep reusable base styles easy to override.

```dot
"matching declarations" -> "origin and importance"
"origin and importance" -> "layer precedence"
"layer precedence" -> "specificity"
"specificity" -> "scope then source order" [label="tie"]
```

## Worked example

Inside a single layer, `#first` scores one ID and `.lesson.saved` scores two classes. The ID wins. The second card places its ID rule in the earlier base layer so the state wins despite lower specificity. The third card has two declarations of equal priority where the later one wins.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>CSS cascade and specificity</title>
<style>
@layer base, state;
@layer base {
  #second { color: blue }
}
@layer state {
  #first { color: blue }
  .lesson.saved { color: green }
  .tie { color: red }
  .tie { color: purple }
}
</style>
<p class="lesson saved" id="first">A</p>
<p class="lesson saved" id="second">B</p>
<p class="tie">C</p>
<pre id="report"></pre>
<script>
const colors = [...document.querySelectorAll("p")].map(p =>
  p.textContent + " " + getComputedStyle(p).color);
document.querySelector("#report").textContent = colors.join("\n");
</script>
</html>
```

```text
A rgb(0, 0, 255)
B rgb(0, 128, 0)
C rgb(128, 0, 128)
```

## Reading the result

The first card is blue, the second green and the third purple. The browser serializes the computed colors as RGB values. The named color green uses a channel value of 128. A developer expecting 255 could misdiagnose a valid result as a failed rule.

Move the second ID rule out of its layer into a normal unlayered block. It now wins. In the browser's Styles panel, locate the crossed-out declaration and inspect the layer before counting selector components. Restore the ID rule to base or replace the ID selector with a reusable low-specificity selector.

A cascade decision concerns one property at a time. A losing color declaration does not discard a separate winning padding declaration in the same rule. Adding important everywhere makes later exceptions more expensive to reason about.

## Interview questions

### Why can a less specific rule win?

Layer precedence applies before specificity for otherwise comparable declarations. Put both rules in one layer and the outcome may change.

### Does an inherited ID rule beat a declaration on the child?

The child uses its own applicable value first. Inheritance supplies a value when the property's rules call for it. The parent's specificity is not transferred to the child.

### How would you integrate a third-party theme?

Put ordinary vendor defaults in an early layer and component states in a later one. Inspect important declarations separately because the layer order reverses for them.

## Revision

Inspect the exact property, confirm that the rule matches, compare precedence and only then compute specificity and resolve ties.
