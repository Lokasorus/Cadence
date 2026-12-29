<img align="right" width="158" alt="Cadence study companion" src="app/src/main/assets/otto0.webp">

# Cadence

A tablet-first Android study planner that connects coding practice, repository notes, reading and daily goals. Start with a solved problem, review how your solution works and schedule the next attempt from the same screen.

**Version 1.2** · Android 10+ · Java and WebView · Local storage

[User guide](docs/guide.md) · [Architecture](docs/architecture.md) · [Build and test](docs/development.md) · [Privacy and backup](docs/guide.md#privacy-and-recovery)

## Try a study session

1. In **Planner**, create a daily goal such as “Review two graph problems” and set the target to two.
2. Open **Accounts → Add account** and connect a coding profile. For an offline example, import the [sample problem](docs/guide.md#import-older-solutions) instead.
3. Open **Problems** and choose a solution. Read the inferred strategy alongside the source lines. Use **Again**, **Good** or **Easy** to schedule the next review.
4. Start the focus timer on **Today**. When you finish, update your goal and explore your activity by day or week.

## Explore the app

| Area | What you can do |
| --- | --- |
| Coding practice | Combine LeetCode, Codeforces, AtCoder, CodeChef and GeeksforGeeks records. Attach solution files and review detected patterns. |
| Repositories | Connect GitHub, follow likely imports, search files and organize starred repositories by topic. |
| Web notes | Extract passages from a public article. Optionally generate notes or ask follow-up questions using OpenRouter. |
| Bookshelf | Read local PDFs, bookmark pages and return to the last reading position. |
| Learning | Review CS fundamentals, experiment with system capacity and track generative and agentic AI courses. |
| Progress | Track habits and goals, explore the study map and switch between four themes with optional reduced motion. |

**Sync limits** — Public profiles may omit older submissions or source code. Cadence requests daily refreshes, which Android can defer. See [coverage by platform](docs/guide.md#sources-and-sync-scope) before importing history.

**Optional AI** — No API key is required for local analysis. For chat, use **Web notes → AI setup** and enter your own key in the native dialog. Review attached text before sending it to OpenRouter and its model provider. Free routes have usage limits.

## Build from source

Install JDK 17 and Android SDK 35, then run these commands from the repository root.

```sh
sh gradlew :app:assembleDebug
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

On Windows, use `gradlew.bat`. The second command requires an authorized Android device or emulator. The original signing key is excluded. Use a matching certificate for in-place updates. Read the [developer guide](docs/development.md) for offline tests and tablet checks.

## Third-party notices

[Gradle wrapper](NOTICE-Apache-2.0.txt) · [jsoup](app/src/main/assets/jsoup-license.txt) · [DM Sans](app/src/main/assets/Font-License.txt)
