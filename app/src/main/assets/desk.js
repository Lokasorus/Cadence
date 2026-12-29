"use strict";
let volumes = [],
  shelfTab = "All books",
  bookTerm = "",
  noteTerm = "",
  requestText = "",
  pendingNote = false,
  noteError = "";
function getVolumes() {
  volumes = JSON.parse(Device.shelf ? Device.shelf() : "[]").sort(
    (a, b) => (b.last || b.added) - (a.last || a.added),
  );
}
function refreshShelf() {
  getVolumes();
  if (["shelf", "today"].includes(page) && $("#layer").hidden) render();
}
const percentRead = (b) => (b.count ? Math.round((b.page * 100) / b.count) : 0);
function binding(b) {
  if (b.cover && /^[a-zA-Z0-9+/=]+$/.test(b.cover))
    return (
      '<div class="binding realCover"><img alt="" src="data:image/jpeg;base64,' + b.cover + '"></div>'
    );
  let idx = parseInt(b.id.slice(0, 4), 16) % 5 || 0;
  return `<div aria-hidden="true" class="binding cover${idx}"><span>CADENCE &nbsp; / &nbsp; PDF</span><b>${E(b.title)}</b><i></i></div>`;
}
function recentVolume() {
  let b = volumes.find((x) => !x.finished);
  return button(
    `${b ? binding(b) : tile("shelf", "peach")}<div class="grow"><div class="eyebrow">${b ? "Continue reading" : "Bookshelf"}</div><h3>${E(b ? b.title : "Add your first PDF")}</h3>${b ? `<small>Page ${b.page} of ${b.count || "…"} · ${percentRead(b)}%</small>${bar(b.finished ? 1 : b.page, b.finished ? 1 : b.count)}` : "<small>Pick up where you left off.</small>"}</div>${icon(b ? "go" : "plus")}`,
    () => (b ? Device.readPDF(b.id) : Device.choosePDF()),
    "card continue",
  );
}
function manageBook(b) {
  function change(op, v = "") {
    if (Device.editPDF(b.id, op, v)) {
      closeSheet();
      refreshShelf();
    } else notice("Couldn’t update this book");
  }
  modal(
    "Book details",
    () => `${field("Display title", "bookTitle", b.title, "text", 'maxlength="200"')}${btn("Rename", () => change("title", val("bookTitle")), "primary")}<small>${(b.size / 1048576).toFixed(1)} MB · ${(b.marks || []).length} bookmarks · Page ${b.page} of ${b.count || "…"}</small>
  ${btn(b.finished ? "Move to reading" : "Mark finished", () => change("done"), "soft", "check")}
  ${btn("Remove from shelf", () => ask("Remove this book?", "The copy in Cadence, its reading position and bookmarks will be deleted. The original PDF stays in your files.", "Remove", () => change("remove")), "danger")}`,
  );
}
function bookshelf() {
  let n = volumes.filter((b) => !b.finished).length;
  return (
    head(
      "Bookshelf",
      n + " in progress  ·  " + (volumes.length - n) + " finished",
      btn("Add PDF", () => Device.choosePDF(), "primary", "plus"),
    ) +
    `<div class="stack">${n ? recentVolume() : !volumes.length ? `<section class="hero">${deskArt()}<div class="eyebrow">Private library</div><h2>Read at your pace</h2><p>Save a copy on this tablet and resume on the same page, even offline.</p>${btn("Choose a book", () => Device.choosePDF(), "primary", "book")}</section>` : ""}
  ${
    volumes.length
      ? `<div class="between tools"><div class="actions">${["All books", "Reading", "Finished"]
          .map((t) =>
            button(
              t,
              () => {
                shelfTab = t;
                render();
              },
              "pill " + (t === shelfTab ? "on" : ""),
            ),
          )
          .join(
            "",
          )}</div><input type="search" id="bookFind" aria-label="Search books" placeholder="Find a book" value="${E(bookTerm)}"></div><section class="shelves" id="library"></section>`
      : ""
  }
  <div class="card"><h3>Reader controls</h3><p class="tagline">Swipe or tap the edges to turn pages. Pinch to zoom, drag to pan or double-tap to reset. Tap the centre for a clean page. Tap the page number to jump, or star a page to bookmark it.</p><small>Unlocked PDFs up to 512 MB. Books and bookmarks stay on this device and are excluded from journal backups.</small></div></div>`
  );
}
function shelfRows() {
  if (!$("#library")) return;
  let items = volumes.filter(
    (b) =>
      (shelfTab === "All books" || (shelfTab === "Finished") === !!b.finished) &&
      b.title.toLowerCase().includes(bookTerm.toLowerCase()),
  );
  $("#library").innerHTML =
    items
      .map(
        (b) =>
          `<article class="volume card">${button(binding(b) + `<strong class="wrap">${E(b.title)}</strong>`, () => Device.readPDF(b.id), "fill", "Read " + b.title)}<div class="between"><small>${b.finished ? "Finished" : "Page " + b.page + " / " + (b.count || "…")}</small>${sq("edit", () => manageBook(b), "Manage " + b.title)}</div>${bar(b.finished ? 1 : b.page, b.finished ? 1 : b.count)}</article>`,
      )
      .join("") || empty("No matching books.");
  $("#bookFind").oninput = (e) => {
    bookTerm = e.target.value;
    shelfRows();
  };
}
function research(topic) {
  if (aiJob || pendingNote) return notice("Please wait for the current request");
  webMode = "extract";
  webPreview = null;
  noteError = chatError = "";
  requestText = topic;
  go("notes");
  $("#prompt").focus();
}
function parseInstruction(s) {
  let url = s.match(/https:\/\/[^\s<>"']+/i),
    n = s.match(/\b(10|[1-9])\s*(?:bullet|point|key|takeaway)/i);
  let query = url
    ? url[0].replace(/[.,;!?]+$/, "")
    : s
        .replace(
          /^(?:please\s+)?(?:(?:can|could|would)\s+you\s+)?(?:(?:make|take|get|create|import|give|fetch|write|find|prepare|generate|explain|summari[sz]e|research|tell|search)\b\s*)?(?:me\s+)?(?:(?:a|some|quick|brief|short|detailed|revision|study|the|key|\d+|bullet)\s+)*(?:(?:notes?|points?|takeaways?|summary|information|overview)\s+)?(?:(?:about|for|on|of|from)\s+)?/i,
          "",
        )
        .replace(/\s+(?:in|with)\s+\d+\s+(?:key\s+)?(?:bullet\s+)?(?:points?|takeaways?).*$/i, "")
        .replace(/\?$/, "")
        .trim();
  return { query, points: n ? Number(n[1]) : 5 };
}
function sendNote() {
  if (pendingNote) return;
  requestText = val("prompt");
  let { query, points } = parseInstruction(requestText);
  if (!query || (!query.startsWith("https://") && (query.length > 160 || query.includes("://"))))
    return notice("Enter a short topic or a public HTTPS link");
  pendingNote = true;
  noteError = "";
  render();
  Device.webNote(query, points);
}
function receiveNote(json) {
  if (!pendingNote) return;
  pendingNote = false;
  let data = JSON.parse(json);
  if (!data.body) {
    noteError =
      "I couldn’t extract notes. Try a specific topic or a public HTTPS article that opens without signing in.";
    if (page === "notes") render();
    else notice("Web notes couldn’t read this source");
    return;
  }
  if (webMode === "summary") {
    webPreview = { title: data.title, url: data.url, body: data.body.slice(0, 16000) };
    if (page === "notes") render();
    else notice("Review the source in Web notes");
    return;
  }
  const prompt = requestText;
  requestText = "";
  if (!storeStudyNote({ ...data, prompt })) requestText = prompt;
}
function readNote(n) {
  modal(
    n.title,
    () => `<div class="box note">${E(n.prompt)}</div><div class="between">${tag(n.edited ? "Edited note" : n.model ? "AI · " + n.model : "Source excerpts", "purple")}${n.url ? btn("Source", () => Device.browse(n.url), "", "link") : ""}${btn("Ask AI", () => startChat("Quiz me on the key ideas in these notes.", n.title, n.body, n.url), "soft", "ai")}</div>
 <small class="wrap">${n.url ? E(n.url) + " · " : ""}${E(new Date(n.created).toLocaleDateString())}</small>
 <article class="card stack extracts">${
   n.model
     ? `<div class="note">${E(n.body)}</div>`
     : n.body
         .split(/\n\n+/)
         .map((s) => {
           let a = s.split("\n");
           return a.length > 1
             ? `<div><h3>${E(a.shift())}</h3><p class="note">${E(a.join("\n"))}</p></div>`
             : `<p>${E(s)}</p>`;
         })
         .join("")
 }</article>
 <div class="actions">${btn(
   n.pin ? "Unpin" : "Pin",
   () => {
     n.pin = !n.pin;
     save();
     render();
     readNote(n);
   },
   "soft",
   "star",
 )}
 ${btn(
   "Edit note",
   () =>
     modal(
       "Edit note",
       () =>
         field("Title", "nt", n.title) +
         area("Notes", "nb", n.body, "longNote") +
         btn(
           "Save changes",
           () => {
             if (!val("nt") || !val("nb")) return notice("Add a title and note");
             const old = { ...n };
             n.title = val("nt");
             n.body = val("nb");
             n.edited = true;
             if (!save()) {
               Object.assign(n, old);
               return;
             }
             render();
             readNote(n);
           },
           "primary",
         ),
     ),
   "",
   "edit",
 )}
 ${btn("Copy", () => {
   Device.copy(n.title + "\n\n" + n.body + "\n\n" + n.url);
   notice(n.url ? "Copied with source" : "Copied");
 })}
 ${btn(
   "Delete",
   () =>
     ask("Delete note?", n.title, "Delete", () => {
       delete db.webNotes[n.id];
       commit();
     }),
   "danger",
 )}</div>`,
  );
}
function noteRows() {
  $("#prompt").onkeydown = (e) => {
    if (e.key === "Enter" && !e.isComposing) submitStudy();
  };
  $("#prompt").oninput = (e) =>
    webMode === "chat" ? (chatDraft = e.target.value) : (requestText = e.target.value);
  const thread = $(".thread");
  if (thread) thread.scrollTop = thread.scrollHeight;
  $("#noteFind").oninput = (e) => {
    noteTerm = e.target.value;
    noteRows();
  };
  $("#noteList").innerHTML =
    Object.values(db.webNotes || {})
      .filter((n) =>
        (n.title + " " + n.prompt + " " + n.body).toLowerCase().includes(noteTerm.toLowerCase()),
      )
      .sort((a, b) => Number(!!b.pin) - Number(!!a.pin) || b.created - a.created)
      .map((n) =>
        button(
          `<div class="between"><small>${E(n.model || (n.url || "").split("/")[2] || "Note")} · ${E(new Date(n.created).toLocaleDateString())}</small>${icon(n.pin ? "star" : "right")}</div><h2>${E(n.title)}</h2><p>${E(n.body.replace(/^[^\n]+\n/, "").slice(0, 155))}…</p>`,
          () => readNote(n),
          "card stack lesson",
        ),
      )
      .join("") || empty(noteTerm ? "No matches." : "Your first import will appear here.");
}

function deskArt() {
  return `<svg class="deskArt" viewBox="0 0 300 228" aria-hidden="true">
<circle cx="166" cy="110" r="99" fill="#fffaeb"/><ellipse cx="154" cy="194" rx="128" ry="13" fill="#d7b278" opacity=".53"/>
<g stroke="#173f36" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
<path d="M227 151Q240 74 274 30M233 128Q243 97 216 61M239 110Q265 77 289 80" fill="none"/>
<path d="M244 85Q240 44 278 22Q279 64 244 85M235 99Q203 91 207 49Q228 61 235 99M242 108Q257 74 294 77Q278 107 242 108" fill="#388868"/>
<path d="M244 84L269 40M234 98L214 65M249 102L280 84" stroke="#b1daa0" fill="none" stroke-width="1.7"/>
<path d="M210 120H270L260 174Q242 182 221 175Z" fill="#d78962"/><path d="M207 116H273V130H207Z" fill="#f79970"/>
<path d="M26 160H200V196H26Q5 178 26 160" fill="#3d9275"/>
<path d="M184 160H216V196H184Q165 178 184 160" fill="#2b6b56"/>
<path d="M185 166H213Q208 177 213 190H185Q174 178 185 166" fill="#fff9dc"/>
<path d="M36 166V190M43 166V190M142 166V190M149 166V190" stroke="#b3d998"/><path d="M64 178H119" stroke="#ffd991" stroke-width="5"/>
<path d="M45 128H202Q225 146 202 160H45Z" fill="#f58056"/>
<path d="M42 128H108Q90 143 108 160H42Z" fill="#db5c38"/><path d="M44 133H99Q90 144 99 155H44Q54 145 44 133Z" fill="#fff6d8"/>
<path d="M143 137H176V151H143Z" fill="#faeac9"/>
<g transform="rotate(-10 118 105)">
<path d="M35 72L130 87L212 68L215 115L129 138L30 123Z" fill="#163f35"/>
<path d="M35 66Q90 54 130 84Q162 60 210 55L212 109L129 132L35 116Z" fill="#f1dbaa"/>
<path d="M35 99L127 123L210 97M35 108L127 128L210 103" fill="none" stroke="#af8b55" stroke-width="1.5"/>
<path d="M128 124Q98 93 29 96L42 49Q101 43 131 83Q149 43 195 36L212 94Q168 93 128 124" fill="#fffdf3"/>
<path d="M131 83L128 124M50 64Q94 64 115 88M47 75Q78 74 102 89M150 78Q165 61 186 58M148 89Q172 73 191 71" fill="none" stroke="#aba68c" stroke-width="2"/>
<path d="M160 106L177 146L186 133L195 135L176 101Z" fill="#b79bfa"/>
</g>
<path d="M226 153Q270 134 261 165Q259 178 237 178" fill="none" stroke-width="10"/><path d="M226 153Q270 134 261 165Q259 178 237 178" fill="none" stroke="#fff6de" stroke-width="5"/>
<path d="M190 144H246L242 181Q240 194 218 194T193 181Z" fill="#c7b6f7"/><ellipse cx="218" cy="144" rx="28" ry="6" fill="#77452d"/>
<path d="M212 158Q219 169 226 158" fill="none"/>
<path d="M220 133Q228 119 218 110T221 89M210 129Q212 122 206 115" fill="none" stroke="#fff" stroke-width="4"/>
<path d="M105 8Q106 28 123 30Q105 32 105 51Q102 32 87 30Q102 28 105 8ZM23 104Q24 116 35 118Q23 119 22 132Q22 119 10 118Q21 116 23 104Z" fill="#ffbb47"/>
<path d="M65 22V34M59 28H71M207 22H219M213 16V28" fill="none"/></g></svg>`;
}
