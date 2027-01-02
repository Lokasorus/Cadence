# Cadence Study

Public reader and local planner with optional Sign in with ChatGPT. No secrets belong in public assets. D1 journals are partitioned by the identity supplied by Sites dispatch. Run only behind that identity boundary. The SQLite checks use synthetic identities. Browser guest data remains local until explicitly merged. File import and backup use the Android journal format. Use a personal browser profile and keep recovery files private.

Run Node 26, npm run build, npm run validate, node scripts/test.mjs, node scripts/check-sync.mjs. The build copies the versioned schema from drizzle and compresses the reader assets into the worker. The local static preview via npm run dev has no hosted sign-in. Publish through Sites. Preserve D1 and the existing project ID.

The source for Android, 979 articles, the VS Code extension and the Apps Script is maintained at https://github.com/Lokasorus/Cadence/tree/feature/study-library . The web edition adds its own IndexedDB bridge, PDF.js reader, public profile adapters, service worker and routing. The HLD archive preserves the Mannie Tech license. See public/Font-License.txt and public/PDFjs-LICENSE.txt. Fraz's three LearnYard lists are indexed as titles with redirects. See docs/FRAZ.md in the Android source for the snapshot details.

Pair Android using a single-use code. Access can be revoked. Tool keys have write-only scope for a single latest feed. See public/connections.html. No email, calendar or source data is bundled. Sign-out does not wipe personal browser storage. Calendar file alarms and Android notifications require local permission. Contest data is supplied by ContestRadar, Contest Hive and CodeChef. Weather by Open-Meteo.

## Web sign-in

Guests see Sign in with ChatGPT on Today and Accounts. Link coding profile imports public coding history. Only the hosted OAuth route starts a session. On return to Accounts, users may merge guest progress or link Android. An expired session shows a fresh sign-in link. Keep the web-specific changes to public/app.js, code.js, pulse.js, sync.js and web.css when updating shared Android assets.

Set CHROME_BIN and install Python Playwright. Run python scripts/test-sign-in.py http://127.0.0.1:5193 against the preview for synthetic expiry and routing checks. Use the public HTTPS origin instead to check the live OAuth redirect without signing in.

## Interview preview

This tree adds the Practice tab to the web version 5 source. It has not been published. Run the build and test commands above and `node scripts/dev.mjs --port 5296` for a local guest preview. Keep `drizzle/0001_practice.sql` with the existing schema. Apply through the original Sites project after comparing the live revision. Use the owner's authenticated identity and keep D1. The new endpoint accepts deadlines and optional attempt summaries. Detailed practice records stay on the device. Roll back the client and worker to version 5 if needed and leave the additive table intact. Keep the private question files outside public and deployment archives.

## 1.10 interview edition

This release uses a separate Sites project with its own D1 journal, Android application ID and VS Code extension. Do not mix pairing codes or feed keys with the original site. Open /#practice for interviews. The shared case-labs.js adds six scored role cases.

The shared assets now include interview-tools.js, interview-review.js, live-room.js, live-input.js, computer-lab.js and workbench.js. Serve pdf.min.mjs and pdf.worker.min.mjs as JavaScript. Preserve the HTML changes for WebSocket audio and loopback execution. Run the desktop companion against this public folder for local guest testing. Check the 12 sample questions and the round review contract after packaging. No API key is bundled. This deployment does not migrate or modify the original site. See the joint release handoff and the Android source's runner/README.md.
