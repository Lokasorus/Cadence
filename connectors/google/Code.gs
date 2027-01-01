// Install in your personal, unshared Google Apps Script project.
// Only subject lines, thread identifiers, interview titles and times are sent.
function cadenceBrief() {
  const key = PropertiesService.getScriptProperties().getProperty("CADENCE_KEY");
  if (!key) throw Error("Set CADENCE_KEY in Project Settings under Script Properties.");
  const messages = Gmail.Users.Messages.list("me", {
    labelIds: ["INBOX", "IMPORTANT", "UNREAD"], maxResults: 8
  }).messages || [];
  const emails = messages.map(function(m) {
    const x = Gmail.Users.Messages.get("me", m.id, {
      format: "metadata", metadataHeaders: ["Subject"]
    });
    const subject = x.payload.headers.find(h => h.name.toLowerCase() === "subject");
    return {title: (subject?.value || "No subject").slice(0,160), at: Number(x.internalDate), id: x.threadId};
  });
  const interviews = (Calendar.Events.list("primary", {
    timeMin: new Date().toISOString(), timeMax: new Date(Date.now()+30*86400000).toISOString(),
    singleEvents:true, orderBy:"startTime", maxResults:250
  }).items || []).filter(x => /interview|technical round|phone screen|hiring manager/i.test(x.summary || "") &&
    !(x.attendees || []).some(a=>a.self && a.responseStatus==="declined"))
    .slice(0,15).map(x=>({title:x.summary.slice(0,160), at:Date.parse(x.start.dateTime || x.start.date)}));
  const reply = UrlFetchApp.fetch("https://cadence-study-labs.ceruleanray128.chatgpt.site/api/incoming", {
    method: "post", contentType:"application/json", headers:{"X-Cadence-Key":key},
    payload: JSON.stringify({emails,interviews}), followRedirects:false, muteHttpExceptions:true
  });
  if (reply.getResponseCode() !== 200 || !JSON.parse(reply.getContentText()).ok)
    throw Error("Cadence refused the update. Check the connection key.");
}
