# Building and testing

[Overview](../README.md) · [Architecture](architecture.md)

Open this project in Android Studio with JDK 17 and SDK 35. Run `sh gradlew assembleDebug` on macOS or Linux or `gradlew.bat assembleDebug` on Windows. The wrapper uses Gradle 8.9. Output is in `app/build/outputs/apk/debug/`. A self-built APK cannot upgrade the personal build without its signing key. That key is intentionally excluded.

The original personal APK uses the Android 35 build tools, Java compiler, AAPT2, D8, zipalign and apksigner. It targets API 35 and requires API 29. The package is app.cadence. The app uses Android, WebView and jsoup 1.21.2 (MIT license in app/src/main/assets/jsoup-license.txt).

- Reader.java, Shelf.java and the isolated Pages service manage PDF viewing and progress. WebNotes.java retrieves and parses web sources. desk.js renders the dashboard, shelf and note interface. intuition.js performs code analysis.
- Tutor.java and chat.js implement the optional OpenRouter client. The offline tests use simulated replies. pulse.js and motion.css contain the tablet interactions. art/orbit.py builds the companion frames in Blender.
- Main.java exposes a small bridge between packaged local content and native storage, Android’s document picker, external browser and account controls.
- Daily.java schedules refreshes, manages the encrypted token and serializes downloads.
- Profiles.java implements the public clients and archive reader.
- app.js handles date logic and the journal. code.js covers accounts, import and spaced review. repo.js builds source guides. learn.js contains lessons and the simulator.
- tests/ArchiveTest.java runs an offline repository fixture. tests/SyncTest.java accepts platform and username arguments such as LeetCode~YOUR_HANDLE. Use a desktop JDK with org.json 20240303 on its classpath. Network tests save snapshots locally.

## Run the checks

Use a Unix shell at the project root, JDK 17 and Node.js. The first two commands after directory creation download the same desktop libraries used for the Java fixtures. No user account or API key is required.

```sh
mkdir -p build/deps
curl -fL https://repo.maven.apache.org/maven2/org/json/json/20240303/json-20240303.jar -o build/deps/json.jar
curl -fL https://repo.maven.apache.org/maven2/org/jsoup/jsoup/1.21.2/jsoup-1.21.2.jar -o build/deps/jsoup-1.21.2.jar
mkdir -p build/tests
javac -cp build/deps/json.jar:build/deps/jsoup-1.21.2.jar -d build/tests app/src/main/java/app/cadence/{Profiles,WebNotes,Tutor}.java tests/*.java
java -cp build/tests:build/deps/json.jar app.cadence.ArchiveTest
java -cp build/tests:build/deps/json.jar:build/deps/jsoup-1.21.2.jar app.cadence.WebNotesTest
java -cp build/tests:build/deps/json.jar app.cadence.TutorTest
node tests/intuition.test.cjs
```

The browser checks use a simulated Android bridge. Run these with Python 3 and Playwright.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install playwright
python3 -m playwright install chromium
export CHROME_BIN="$(python3 -c 'from playwright.sync_api import sync_playwright; p=sync_playwright().start(); print(p.chromium.executable_path); p.stop()')"
python3 tests/chat.py
python3 tests/interaction.py
```

DM Sans is bundled under the SIL Open Font License in app/src/main/assets/Font-License.txt. The Gradle wrapper is distributed under the Apache 2.0 license.

## Check on Android

1. Add a habit with a target of two. Increment it twice, change dates and verify that each day has an independent count.
2. Open a PDF, turn a page, close the reader and restart Cadence. Verify that the reader returns to the saved page.
3. Add a sample solution. Compare the detected evidence with the source lines and select a recall rating. Check the next due date.
4. In Web notes preview a source. Confirm that AI waits for Send to AI. A real connection test requires your own OpenRouter key.
5. Export a test journal and inspect it. Use a disposable profile when testing restore because it replaces the journal.

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Missing historical solves | Review the [provider limits](guide.md#sources-and-sync-scope) and import older submissions. |
| Repository guide has gaps | Check the default branch, skipped paths and [file limits](guide.md#code-guides). |
| AI has no response | Run Test connection, check provider permissions and try Auto (free) if a model is unavailable. |
| Android rejects the update | Check the package name, version code and signing certificate. Export important data before changing installations. |
