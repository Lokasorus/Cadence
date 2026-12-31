# Cadence Plus 1.5 setup

## Android build

Install Android Studio with JDK 17, Android SDK 35 and Platform Tools. From the repository root:

```sh
./gradlew :app:assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

On Windows use `gradlew.bat`. Android 10+ and an up-to-date Android System WebView are required. The application ID is `app.cadence.plus`; the release signing key is excluded. Cadence Labs 1.4 has a different app ID/signing key. Follow the README backup and restore procedure to migrate, and keep the old installation until verified.

## Curriculum and testing

Bundled assets make offline use possible. To regenerate the reading notes and verify them, install Python 3 and Node.js, then:

```sh
python3 course/notes.py
node tests/notes.cjs
node tests/intuition.test.cjs
```

See the README's workshop checks for C++ generation (g++, clang-format), optional Python/Playwright and Chromium browser tests, and JDK/org.json merge and archive checks. The existing online web edition is linked in README; its hosting environment is separate from the Android build. No hosted account service or API key is bundled.

## Optional integrations

Configure your own Nextcloud HTTPS server, OpenRouter key, or read-only GitHub token through Accounts and AI setup in-app. Do not put secrets or backups into Git. Use a test account for sync and confirm restoration before relying on it.
