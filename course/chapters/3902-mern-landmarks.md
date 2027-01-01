{"id": "mern-landmarks", "p": "mern", "g": "MERN full stack", "module": "Web and frontend foundations", "title": "Semantic HTML and landmarks", "level": "Beginner", "tags": ["Give the lesson page a structure that survives the loss of styling", "Web and frontend foundations"], "prerequisites": "Basic HTML tags and the browser DOM", "related": ["mern-page", "browser"], "sources": {"Page Regions | Web Accessibility Initiative (WAI) | W3C": "https://www.w3.org/WAI/tutorials/page-structure/regions/", "Headings | Web Accessibility Initiative (WAI) | W3C": "https://www.w3.org/WAI/tutorials/page-structure/headings/"}, "date": "2027-01-01"}

## Give the lesson page a structure that survives the loss of styling

A student using a screen reader wants to skip course navigation and jump to the current lesson. A page built from identical div elements can look clear to a sighted reader because spacing and type size imply a hierarchy. Those styling choices alone provide little information to software that navigates by role and heading.

Semantic HTML expresses the purpose of content. A landmark is a region with a recognizable role, such as navigation or main content. A heading identifies a section in a separate outline. Readers can use either structure to move through the document. A main landmark can contain several headings and a short navigation region can have an accessible name without a visible heading.

## Match the element to the task

Use a top-level header for site context, nav for a major group of links, main for the dominant content and article for a self-contained lesson. A top-level footer can hold publication information. A header nested in an article has local meaning. It does not serve as the page banner.

When two navigations have different purposes, give them distinct names such as Lessons and On this page. Keep headings in a logical hierarchy. A visually smaller subheading can still be an h2 when it introduces a peer of another h2. Set its size in CSS.

```dot
"skip link" -> "main lesson"
"page header" -> "Lessons navigation"
"main lesson" -> "article"
"article" -> "h1 Queues"
"h1 Queues" -> "h2 Operations"
"h1 Queues" -> "h2 Costs"
```

## Worked example

The page begins with a link to the primary content. Its fragment points to an existing ID. A negative tabindex makes the destination focusable without inserting an extra stop in the normal Tab sequence. The small report checks structural facts while the accompanying browser test inspects the exposed main and navigation roles.

## Implementation

Save as `index.html`. Open it in a current Chrome or Chromium browser. The report below uses an 800 CSS pixel viewport unless stated otherwise. No packages or server are needed. Close the tab to end the exercise.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Semantic HTML and landmarks</title>
<a href="#lesson">Jump to lesson</a>
<header>Study library</header>
<nav aria-label="Lessons">
  <a href="#operations">Operations</a>
  <a href="#costs">Costs</a>
</nav>
<main id="lesson" tabindex="-1">
  <article>
    <h1>Queues</h1>
    <h2 id="operations">Operations</h2>
    <p>Enqueue at the back. Dequeue at the front.</p>
    <h2 id="costs">Costs</h2>
    <p>A ring buffer moves the head index.</p>
  </article>
</main>
<footer>Data structures</footer>
<pre id="report"></pre>
<script>
const all = selector => [...document.querySelectorAll(selector)];
const outline = all("main h1,main h2").map(h => h.textContent);
const links = all("a").every(a => document.getElementById(a.hash.slice(1)));
document.querySelector("#report").textContent =
  [all("main").length, outline.join(" > "), links].join(" / ");
</script>
</html>
```

```text
1 / Queues > Operations > Costs / true
```

## Reading the result

The first number counts main elements. The sequence records heading order. The final Boolean checks that every link has a target. Rename the costs ID to price while leaving its link unchanged. The report becomes false, demonstrating a failure that a screenshot would miss. Restore the ID and try the first link with the keyboard.

The check cannot tell whether a heading is descriptive or whether a reader using assistive technology can follow the resulting focus path comfortably. Inspect the accessibility tree and test with a screen reader. Adding a named region to every paragraph can make landmark navigation noisy. Prefer a few meaningful destinations and use headings for the finer outline.

## Interview questions

### Why use a link for Jump to lesson?

The intent is navigation to a document location. A button is appropriate for an operation such as saving the lesson. Native controls also carry their expected keyboard behavior.

### Can there be two nav elements?

Yes. Name distinct groups so a reader can distinguish them. If the same navigation is repeated, equivalent names can identify its shared purpose.

### How would an app handle a modal over the lesson?

Preserve the underlying document structure. Move focus into the dialog when opened, keep inactive content out of the interaction path and return focus to the invoking control when it closes.

## Revision

Give major regions a purpose, organize sections by heading level and verify that each navigation shortcut reaches its intended destination.
