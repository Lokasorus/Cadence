"use strict";
const freeNames = ["GLM 5.3 Free", "Gemma 4 31B", "Auto (free)"];
const modelIndex = () => ([0, 1, 2].includes(db.freeModel) ? db.freeModel : 2);
const aiReady = () => !!(Device.hasAiKey && Device.hasAiKey());
let aiJob = null,
  testResult = "",
  chatHistory = [],
  attachment = null,
  chatDraft = "",
  chatError = "",
  webMode = "extract",
  webPreview = null;
function aiSetup() {
  const ready = aiReady();
  modal(
    "AI setup",
    () => `<div class="card stack" id="aiSettings">
 <div class="between"><h3>OpenRouter</h3>${tag(ready ? "Key in session" : "Key needed", ready ? "mint" : "peach")}</div>
 <p>OpenRouter hosts the models. Create a key named Cadence and paste it in Add key. The key stays in this tab until reload. It goes directly to OpenRouter and is excluded from backups.</p>
 <div class="actions">${btn("Get free key", () => Device.browse("https://openrouter.ai/settings/keys"), "soft", "link")}
 ${btn(ready ? "Replace key" : "Add key", () => Device.aiKey(false), "primary")}
 ${ready ? btn("Remove key", () => ask("Remove key?", "This removes the key from Cadence. Revoke it separately in OpenRouter.", "Remove key", () => Device.aiKey(true)), "danger") : ""}</div></div>
 <div class="card stack"><h3>Free models</h3>
 <div class="actions">${freeNames
   .map((n, i) =>
     btn(
       n,
       () => {
         if (aiJob) return notice("Wait for the current reply");
         db.freeModel = i;
         save();
         testResult = "";
         render();
         aiSetup();
       },
       modelIndex() === i ? "primary" : "",
     ),
   )
   .join("")}</div>
 <small>Free access has usage limits. Auto picks an available free model. Cadence has no paid fallback.</small>
 <p>OpenRouter and the selected provider receive your prompt, recent chat turns and any attached text. Check their data policies before sharing. Keep private code, passwords and personal details out.</p>
 ${ready ? btn("Test connection", () => requestTutor("test", "Reply with OK."), "soft", "ai") : ""}
 <small role="status">${E(aiJob?.kind === "test" ? "Testing…" : testResult || "The connection test sends a short greeting only.")}</small></div>
 ${btn("Done", closeSheet, "primary")}`,
  );
}
function keyChanged() {
  testResult = "";
  render();
  aiSetup();
}
function clearChat() {
  chatHistory = [];
  attachment = null;
  chatDraft = chatError = "";
}
function startChat(question, title, body, url = "") {
  if (aiJob || pendingNote) return notice("Please wait for the current request");
  const open = () => {
    clearChat();
    webMode = "chat";
    chatDraft = question;
    if (body) attachment = { title, body: (title + "\n\n" + body).slice(0, 16000), url };
    go("notes");
  };
  if (chatHistory.length || chatDraft)
    ask(
      "Start a new chat?",
      "Unsaved messages in the current chat will be discarded.",
      "Start chat",
      open,
    );
  else open();
}
function requestTutor(kind, question, source = null) {
  if (aiJob || pendingNote) return notice("Already working on a request");
  if (!aiReady()) return aiSetup();
  if (!question.trim()) return notice("Type a question first");
  const id = uid(),
    turns =
      kind === "chat" ? chatHistory.slice(-4).flatMap((x) => [x.question, x.text.slice(0, 6500)]) : [];
  turns.push(question.slice(0, 6500));
  const input = { model: modelIndex(), turns, context: source?.body || "", test: kind === "test" };
  aiJob = { id, kind, question, source };
  chatError = testResult = "";
  if (!Device.askAI(id, JSON.stringify(input))) {
    aiJob = null;
    return notice("Please wait for the previous reply.");
  }
  if (kind === "test") aiSetup();
  else render();
}
function receiveAI(id, json) {
  if (typeof interviewStudio !== "undefined" && interviewStudio.receive(id,json)) return;
  if (aiJob?.id !== id) return;
  const { kind, question, source } = aiJob;
  aiJob = null;
  let data;
  try {
    data = JSON.parse(json);
  } catch {
    data = { error: "Couldn’t read the reply. Try again." };
  }
  if (kind === "test") {
    testResult = data.error || "Connected · " + data.model;
    if ($("#aiSettings")) aiSetup();
    else notice(testResult);
    return;
  }
  if (data.error) {
    chatError = data.error;
  } else {
    const text = data.text + (data.cut ? "\n\n[Answer ended at the model’s output limit.]" : "");
    if (kind === "chat") {
      chatHistory.push({ question, text, model: data.model });
      chatDraft = "";
    } else {
      const note = {
        title: source.title,
        body: text,
        model: data.model,
        prompt: question,
        url: source.url,
      };
      if (storeStudyNote(note)) {
        webPreview = null;
        requestText = "";
        return;
      }
    }
  }
  if (page === "notes") render();
  else notice(chatError || "Reply ready in Web notes");
}
function storeStudyNote(data) {
  const note = { ...data, id: uid(), created: Date.now() };
  if (!db.webNotes) db.webNotes = {};
  db.webNotes[note.id] = note;
  if (!save()) {
    delete db.webNotes[note.id];
    notice("Storage full. Make space and try again.");
    return false;
  }
  noteTerm = noteError = chatError = "";
  if (page === "notes") {
    render();
    if ($("#layer").hidden) readNote(note);
  } else notice("Saved to Web notes");
  return true;
}
function previewText(a) {
  return `<details class="card attached"><summary>${E(a.title)} · ${a.body.length.toLocaleString()} characters</summary><pre>${E(a.body)}</pre></details>`;
}
function setMode(mode) {
  if (aiJob || pendingNote) return notice("Please wait for the current request");
  if (mode !== webMode && webMode === "summary") webPreview = null;
  webMode = mode;
  noteError = chatError = "";
  render();
}
function submitStudy() {
  if (aiJob || pendingNote) return;
  if (webMode === "chat") return requestTutor("chat", val("prompt"), attachment);
  if (webMode === "summary" && webPreview)
    return requestTutor(
      "summary",
      "Write revision notes from these excerpts. Follow this request: " +
        requestText.replace(/https:\/\/\S+/gi, "[article]"),
      webPreview,
    );
  sendNote();
}
function notebook() {
  const chat = webMode === "chat",
    summary = webMode === "summary",
    busy = !!aiJob || pendingNote;
  const preview = summary ? webPreview : null;
  const title = chat ? "Ask Cadence" : summary ? "Turn a source into notes" : "What are you studying?";
  const help = chat
    ? "Ask a question or study an attachment. Save useful answers below."
    : summary
      ? "Enter a topic or public HTTPS link. Review the extracted passages before sending them to AI."
      : "Topics go to English Wikipedia. A public HTTPS link reads that page directly.";
  const suggestions = chat
    ? ["Quiz me on DBMS", "Trace a BFS by hand", "Compare RAG and fine-tuning"]
    : ["Explain binary search", "3 points on deadlock", "Notes on vector databases"];
  return (
    head(
      "Web notes",
      "Collect sources, ask questions and save answers for revision.",
      btn("AI setup", aiSetup, "", "ai"),
    ) +
    `<div class="stack"><div class="actions">${[
      ["extract", "Excerpts"],
      ["summary", "Web + AI"],
      ["chat", "AI chat"],
    ]
      .map(([k, t]) => btn(t, () => setMode(k), "pill " + (webMode === k ? "on" : "")))
      .join("")}</div>
 <section class="card stack assistant"><div class="line"><span class="prism"><i></i><i></i><i></i></span><div><h2>${title}</h2><p class="tagline">${help}</p></div></div>
 ${
   chat && attachment
     ? `<div class="stack">${previewText(attachment)}${link("Remove attachment", () => {
         if (!busy) {
           if (chatHistory.length)
             return notice("Use New chat to clear the attachment and conversation");
           attachment = null;
           render();
         }
       })}</div>`
     : ""
 }
 ${chat && chatHistory.length ? `<div class="thread stack">${chatHistory.map((x) => `<div class="bubble note">${E(x.question)}</div><article class="card stack"><small>${E(x.model)}</small><div class="note">${E(x.text)}</div>${btn("Save as note", () => storeStudyNote({ title: attachment?.title || x.question.slice(0, 78), prompt: x.question, body: x.text, model: x.model, url: attachment?.url || "" }), "soft", "notes")}</article>`).join("")}</div>` : ""}
 ${preview ? previewText(preview) : ""}
 <div class="composer"><input maxlength="${chat ? 6500 : 2048}" aria-label="Study request" id="prompt" placeholder="${chat ? "Ask a study question…" : "Make 5 points on virtual memory"}" value="${E(chat ? chatDraft : requestText)}" ${busy || preview ? "disabled" : ""}>${preview ? btn("Send to AI", submitStudy, "primary") : sq("go", submitStudy, chat ? "Send message" : summary ? "Preview source" : "Import notes", "primary")}</div>
 ${
   busy
     ? `<div role="status" class="busy">${pendingNote ? "Reading the source…" : "Waiting for a reply…"}</div>`
     : `<div class="actions">${
         preview
           ? btn("Change source", () => {
               webPreview = null;
               render();
             })
           : chat && (chatHistory.length || attachment)
             ? btn("New chat", () => startChat(""))
             : suggestions
                 .map((t) =>
                   button(
                     E(t),
                     () => {
                       const el = $("#prompt");
                       el.value = t;
                       el.dispatchEvent(new Event("input"));
                       el.focus();
                     },
                     "pill",
                   ),
                 )
                 .join("")
       }</div>`
 }
 ${noteError || chatError ? `<div role="alert" class="danger">${E(noteError || chatError)}</div>` : ""}
 ${chat || summary ? `<div class="actions">${btn(aiReady() ? freeNames[modelIndex()] : "Add OpenRouter key", aiSetup, "soft", "ai")}<small>${chat ? "Send shares the prompt, up to four recent exchanges and attached text" : "Send to AI shares the request and passages"} with OpenRouter and its provider. Avoid secrets. Check answers before relying on them.</small></div>` : "<small>Extracts up to 10 passages and saves the source link on this tablet. Avoid private links or sensitive information.</small>"}</section>
 <div class="between tools"><h2>Saved notes</h2><input id="noteFind" type="search" aria-label="Search notes" placeholder="Search notes" value="${E(noteTerm)}"></div><div class="grid" id="noteList"></div></div>`
  );
}
