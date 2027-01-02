"use strict";
// Local preparation only. Do not retain document bytes, filenames, audio or unselected text.
const interviewTools = (() => {
  let audioCheck = null;
  function stopCheck() {
    const x = audioCheck;
    audioCheck = null;
    if (!x) return;
    clearTimeout(x.timer);
    cancelAnimationFrame(x.frame);
    x.stream?.getTracks().forEach((t) => t.stop());
    x.ctx?.close().catch(() => {});
    x.guard?.disconnect();
  }
  async function testAudio() {
    stopCheck();
    const text = $("#lvCheckStatus"),
      v = $("#lvCheckMeter");
    if (!text) return;
    const x = (audioCheck = {});
    const message = (s) => {
      if (text.isConnected) text.textContent = s;
    };
    x.guard = new MutationObserver(() => {
      if (!text.isConnected && audioCheck === x) stopCheck();
    });
    x.guard.observe($("#layer"), { childList: true, subtree: true });
    try {
      message("Listen for a tone, then say a few words.");
      const ctx = (x.ctx = new AudioContext());
      await ctx.resume();
      if (audioCheck !== x) return;
      const oscillator = ctx.createOscillator(),
        volume = ctx.createGain();
      volume.gain.setValueAtTime(0.045, ctx.currentTime);
      volume.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
      oscillator.connect(volume).connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.38);
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true },
        video: false,
      });
      if (audioCheck !== x) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      x.stream = stream;
      const analyser = ctx.createAnalyser(),
        samples = new Float32Array(1024);
      ctx.createMediaStreamSource(stream).connect(analyser);
      let peak = 0;
      const meter = () => {
        analyser.getFloatTimeDomainData(samples);
        const level = Math.sqrt(
          samples.reduce((sum, n) => sum + n * n, 0) / samples.length,
        );
        v.value = Math.min(100, level * 600);
        if (ctx.currentTime > 0.55) peak = Math.max(peak, level);
        x.frame = requestAnimationFrame(meter);
      };
      meter();
      x.timer = setTimeout(() => {
        message(
          peak > 0.004
            ? "Microphone signal detected. If you heard the tone, you’re ready."
            : "No clear signal. Check your input device or use text.",
        );
        v.value = 0;
        stopCheck();
      }, 3500);
    } catch {
      if (audioCheck === x) {
        message(
          "Audio check unavailable. Check microphone permission or use text.",
        );
        stopCheck();
      }
    }
  }
  let sourceTarget;
  async function readDocument(file, target) {
    const source = $("#sourceMaterial"),
      status = $("#sourceStatus");
    if (!source || !file || target !== source) return;
    const current = () =>
      source === document.getElementById("sourceMaterial") &&
      sourceTarget === target;
    let task;
    try {
      if (file.size > 4 * 1024 * 1024 || !file.size) throw Error();
      status.textContent = "Reading on this device…";
      const bytes = new Uint8Array(await file.arrayBuffer());
      let text = "";
      if (new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-") {
        const pdf = await import("./pdf.min.mjs");
        pdf.GlobalWorkerOptions.workerSrc = new URL(
          "./pdf.worker.min.mjs",
          location.href,
        ).href;
        task = pdf.getDocument({
          data: bytes,
          isEvalSupported: false,
          useWasm: false,
          useSystemFonts: true,
          disableFontFace: true,
        });
        const doc = await task.promise;
        for (
          let n = 1;
          n <= Math.min(doc.numPages, 8) && text.length < 30000 && current();
          n++
        ) {
          const page = await doc.getPage(n);
          const rows = await page.getTextContent();
          for (const item of rows.items)
            if (typeof item.str === "string")
              text += item.str + (item.hasEOL ? "\n" : " ");
          text += "\n";
          page.cleanup();
        }
      } else {
        text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
        if (text.includes("\0")) throw Error();
      }
      if (!current()) return;
      source.value = text.trim().slice(0, 30000);
      $("#sourceChoices").replaceChildren();
      status.textContent = source.value
        ? "Review the text below, then find relevant lines. Up to eight pages and 30,000 characters are shown."
        : "No readable text. Paste the relevant lines instead.";
    } catch {
      if (current())
        status.textContent =
          "Use an unlocked text PDF or UTF-8 file up to 4 MB. You can also paste the text.";
    } finally {
      if (task) await task.destroy().catch(() => {});
    }
  }
  function pick() {
    sourceTarget = $("#sourceMaterial");
    if (Device.chooseContext) {
      Device.chooseContext();
      return;
    }
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".txt,.md,.pdf";
    const target = sourceTarget;
    input.onchange = () => readDocument(input.files?.[0], target);
    input.click();
  }
  function imported(data) {
    if (sourceTarget?.isConnected)
      readDocument(
        new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]),
        sourceTarget,
      );
  }
  let split = 49;
  const lastTab = new WeakMap();
  function mountRoom(t, save) {
    const pane = $("#lvLayout");
    if (!pane) return;
    const tabs = $("#lvTabs");
    const view = (key) => {
      lastTab.set(t, key);
      pane.dataset.screen = key;
      for (const x of tabs.querySelectorAll("button"))
        x.setAttribute("aria-pressed", String(x.dataset.screen === key));
    };
    for (const x of tabs.querySelectorAll("button"))
      x.onclick = () => view(x.dataset.screen);
    const size = $("#lvSplit");
    view(lastTab.get(t) || "call");
    size.value = String(split);
    size.oninput = () => {
      split = Number(size.value);
      pane.style.setProperty("--left", split + "%");
    };
    size.oninput();
    const typed = $("#lvTyped");
    if (typed) {
      typed.value = t.unsent || "";
      typed.oninput = () => {
        t.unsent = typed.value;
        save();
      };
      typed.onkeydown = (e) => {
        if (e.key === "Enter" && !e.isComposing)
          typed.nextElementSibling.click();
      };
    }
    const target = $("#lvHold");
    if (!target) return;
    const release = () => cadenceRoom.press(false);
    target.onpointerdown = (e) => {
      e.preventDefault();
      target.setPointerCapture(e.pointerId);
      cadenceRoom.press(true);
    };
    target.onpointerup =
      target.onpointercancel =
      target.onlostpointercapture =
      target.onblur =
        release;
    target.onkeydown = (e) => {
      if ([" ", "Enter"].includes(e.key)) {
        e.preventDefault();
        if (!e.repeat) cadenceRoom.press(true);
      }
    };
    target.onkeyup = (e) => {
      if ([" ", "Enter"].includes(e.key)) release();
    };
  }
  return { testAudio, stopCheck, pick, imported, mountRoom };
})();
