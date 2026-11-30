# Personal Diary (family finance and diary)

- Capacitor 6 app. The web app is source/src/*.js plus base.css and extra.css; `python3 build.py` (in source/) builds dist/pwa/index.html, which is copied to index.html at the repo root.
- New code goes in a new src file named to sort after the last version file, wrapping older functions instead of editing them.
- Native Android parts (widgets, payment alerts, calendar sync, plugin methods) are written by native_setup.py at the root; keep source/native_setup.py identical to it.
- Every update: bump VER in source/src/01-core.js, the cache name in sw.js, and README.txt ("version N" plus a "NEW IN VERSION N" section).
- Tests: Playwright suites in source/test/runNN.py (harness h.py); add one file per version. Check the build with `python3 ci-check.py index.html`, and rebuild from a clean copy of source/ to confirm it matches index.html.
- GitHub Actions (build-apk.yml) builds and signs the APK and updates release "app" (personal-diary.apk and version.json).
- Sync between the family's phones goes through Firebase; what is shared follows the admin's "What to share" choices.

## Rules for all my apps
- Build every requested improvement in one update; ask only when something is truly needed (like credentials).
- Keep the in-app update check: when a newer release exists, the app offers it on opening.
- Never change the app id or the signing key.
- Never commit personal data (names, phone numbers, account or card numbers, balances, messages, emails). Tests use made-up data only.
- Don't publish a Claude artifact copy of the app; the APK from GitHub is the delivery.
- Before saying done: run the tests, screenshot new screens at phone size in light and dark mode, compile-check native code, and have the reviewer agent (.claude/agents/reviewer.md) read the change.
- Work on a branch and merge by pull request. A merge to main builds and publishes a new APK; a change that should not publish one (docs only) gets "[skip ci]" in the merge commit title.
- Finish with a short note: what changed, how to use it, and what could not be tested on a real phone (my test phone is a OnePlus 12R).
- Skills in .claude/skills/: android-apk-release (shipping) and app-update-qa (checks).
