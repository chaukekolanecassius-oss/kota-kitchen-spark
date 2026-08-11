# Android In-App Updates (Google Play)

Kota Kings SA uses the **official Google Play In-App Updates API** (Play Core
`AppUpdateManager`) through a Capacitor bridge. There is no hardcoded version
number anywhere — Google Play itself reports whether a newer `versionCode`
(24, 25, 26, …) is live, so future releases trigger the prompt automatically.

## How it behaves
- Checks on app start and on every `resume` (return to foreground).
- If an update is available → branded "Update available" dialog
  (**Update now** / **Later**).
- **Update now** starts the Play **FLEXIBLE** flow — the app stays usable while
  the update downloads in the background.
- When the download finishes → "Update ready" dialog with **Restart & update**,
  which calls `completeFlexibleUpdate()`.
- **Later** silences the prompt for the current session only; it reappears in a
  later app session.
- If an update was already downloading/downloaded when the app resumes, the
  correct dialog is shown instead of restarting the download.
- Web and iOS: every call is skipped silently (no UI, no errors).

## Files changed
- `src/components/InAppUpdatePrompt.tsx` (new) — check logic + both dialogs.
- `src/App.tsx` — lazily mounts `<InAppUpdatePrompt />`.
- `package.json` / lockfile — added the two plugins below.
- `ANDROID_IN_APP_UPDATES.md` (this file).

Nothing else changed: OneSignal push, package ID `co.median.android.mbxmrja`,
signing config, icons, splash screen and `capacitor.config.ts` are untouched.

## Dependencies added
- `@capawesome/capacitor-app-update@7.2.0` — Capacitor plugin wrapping Play
  Core's `AppUpdateManager` (adds the Gradle dependency
  `com.google.android.play:app-update` automatically).
- `@capacitor/app@7.1.2` — provides the `resume` lifecycle event.

No hand-written native Java/Kotlin was required; the plugin is the native
Android bridge and Gradle picks it up via `npx cap sync`.

## Commands to run locally
```bash
git pull
npm install
npm run build
npx cap sync android
```
Then in Android Studio: **Build → Clean Project**, **Rebuild Project**.

Bump before the next release in `android/app/build.gradle`:
```gradle
versionCode 24        // must be higher than what's live on Play
versionName "1.2.0"
```

## Testing before generating the AAB
In-app updates **cannot** be tested with a debug build installed over USB — Play
must own the install. Options:

1. **Internal app sharing (easiest)**
   - Play Console → *Internal app sharing* → upload the CURRENT AAB
     (e.g. versionCode 23) and install it from the generated link.
   - Upload the NEW AAB (versionCode 24) to internal app sharing too.
   - Open the installed older app → the "Update available" dialog should show.
   - Tap **Update now**, wait for the download, confirm the "Update ready"
     dialog, then **Restart & update**.
2. **`FakeAppUpdateManager`** for automated tests, or the internal testing track
   with two consecutive versionCodes.

Also verify: **Later** hides the dialog for the session; backgrounding and
resuming mid-download shows "Update ready" once complete; push notifications
still arrive normally.
