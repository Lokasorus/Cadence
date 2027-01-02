"use strict";
Device.ready.then(async () => {
  await cloudUI.prepare();
  const script = document.createElement("script");
  script.src = "app.js";
  script.onload = () => {
    Device.start();
    const route = () => {
      const k = location.hash.slice(1) || (new URLSearchParams(location.search).has("accounts")?"account":"today");
      if (Object.hasOwn(nav, k) && k !== page) go(k);
    };
    window.addEventListener("hashchange", route);
    route();
    if (
      "serviceWorker" in navigator &&
      location.protocol === "https:" &&
      !location.hostname.includes("preview")
    )
      navigator.serviceWorker.register("/sw.js").catch(() => {});
  };
  document.body.append(script);
});
