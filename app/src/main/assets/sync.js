"use strict";
const cloudUI = (() => {
  const read = () =>
    typeof Device.cloudStatus === "function"
      ? JSON.parse(Device.cloudStatus())
      : null;
  let rev = read()?.revision || 0,
    prev = "";
  function view() {
    const c = read();
    if (!c) return "";
    prev = JSON.stringify(c);
    return (
      '<section class="card stack"><div class="between"><h2>Device sync</h2>' +
      tag(
        c.connected ? "Nextcloud" : "Local journal",
        c.connected ? "mint" : "iris",
      ) +
      "</div>" +
      (c.owner ? '<b class="wrap">' + E(c.owner) + "</b>" : "") +
      "<p>" +
      E(
        c.status ||
          (c.connected
            ? "Connected"
            : "Sign in to the same Nextcloud account on each device. Your journal stays available offline."),
      ) +
      "</p>" +
      (c.last
        ? "<small>Last sync · " +
          E(new Date(c.last).toLocaleString()) +
          "</small>"
        : "") +
      '<div class="actions">' +
      (c.connected
        ? btn("Sync now", () => Device.cloudSync(), "primary", "sync") +
          btn(
            "Sign out",
            () =>
              ask(
                "Disconnect sync?",
                "Your device will keep its journal. Sign in again with the same account. Revoke the app session in Nextcloud security settings to end server access.",
                "Sign out",
                () => Device.cloudLogout(),
              ),
            "soft",
          )
        : c.busy
          ? btn("Cancel connection", () => Device.cloudLogout(), "soft")
          : btn(
              "Sign in with Nextcloud",
              () => Device.cloudLogin(),
              "primary",
            )) +
      (c.conflict
        ? btn("Export recovery copy", () => Device.recovery(), "soft")
        : "") +
      "</div><details><summary>What syncs?</summary><p>Tasks, notes, imported problems, revisions, reflections, settings and learning progress merge into Cadence-Labs-v1.json. Import the identical PDF on both devices for its position and bookmarks. PDF files, tokens, connected handles, downloaded repositories and running timers stay local. The storage provider can read the journal. Use a private account and save a backup first.</p><p>Changes sync after edits, on return and periodically when Android permits. If both devices change the same value, the remote copy wins and the latest local conflict snapshot is available for export. Signing out leaves the journal on this device and linked to its owner.</p></details></section>"
    );
  }
  function tick() {
    const c = read();
    if (!c || !$("#layer").hidden || document.hidden) return;
    let editing =
      document.activeElement?.matches(
        "textarea,input,select,[contenteditable]",
      ) ||
      document.querySelector(
        "main textarea,main input:not([type=search]):not([type=range])",
      );
    if (c.revision !== rev && !editing) {
      const next = JSON.parse(Device.load());
      if (!next?.version) return;
      db = next;
      rev = c.revision;
      colorSet();
      getVolumes();
      rebuild();
      render();
      notice("Synced changes from another device");
    } else if (page === "account" && prev !== JSON.stringify(c) && !editing)
      render();
  }
  if (read()) setInterval(tick, 2000);
  return { view };
})();
