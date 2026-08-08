# Ship Kota Kings SA to Google Play with Capacitor (replacing Median)

The app is fully prepared. Package id stays **`co.median.android.mbxmrja`**, so this
uploads as a normal **update** of the existing listing — no new app, no new 14‑day test.

---

## 0. One‑time: what you need installed
- Node.js (LTS)
- Android Studio (with Android SDK + JDK bundled)
- The **original keystore** you used for the Median build (Play will reject a
  differently‑signed AAB unless you use Play App Signing — see step 6).

## 1. Get the code on your computer
Export to GitHub from Lovable (top right → GitHub), then:

```bash
git clone <your-repo-url>
cd <your-repo>
npm install
```

If you already cloned it before: `git pull`.

## 2. Build the web app
```bash
npm run build
```
This creates `dist/`. **Never skip this** — Capacitor copies `dist/` into the app.

## 3. Add / sync Android
```bash
npx cap add android      # only the first time
npx cap sync android
```

Verify the baked config has **no** `server` block:
```bash
cat android/app/src/main/assets/capacitor.config.json
```
It should show `appId`, `appName`, `webDir` and `plugins` only. If a `"server"`
key is there, delete it and run `npx cap sync android` again.

## 4. Set the version numbers
Open `android/app/build.gradle` and bump:

```gradle
versionCode 12      // MUST be higher than the current Play Store versionCode
versionName "1.1.0" // what users see
```

Check your current `versionCode` in Play Console → Production → Release history,
then use the next integer above it.

## 5. App icon & splash (removes all Median branding)
In Android Studio:
1. Right‑click `app` → **New → Image Asset**
2. Icon Type: *Launcher Icons (Adaptive and Legacy)*
3. Path: `public/app-icon.png`, Background layer: solid colour `#0f9b63`
4. Finish → this overwrites every `mipmap` icon.

Splash colour is already set to `#0f9b63` in `capacitor.config.ts`, and the
in‑app splash animation is baked into `index.html`, so no Median screen appears.

## 6. Build the release bundle
In Android Studio: **Build → Generate Signed Bundle / APK → Android App Bundle**.

- **If you have the original keystore:** select it, enter the passwords, choose
  `release`, finish. Output: `android/app/release/app-release.aab`.
- **If you lost it and Play App Signing is enabled:** create a new upload key,
  then in Play Console → Setup → App integrity → *Request upload key reset*.

## 7. Test on your phone first
```bash
npm run build && npx cap sync android
```
Then **Build → Clean Project**, **Rebuild Project**, uninstall the old Median app
from the phone, and press **Run**. Confirm:
- no Median splash or bottom bar
- login, menu, cart, checkout work
- push notifications arrive

## 8. Upload to Play Console
Play Console → your app → **Production → Create new release** → upload the
`.aab` → write release notes → **Review release** → **Start rollout**.

Because the package id is unchanged, existing users get it as an update and the
Median branding disappears for everyone.

---

## Golden rule for every future change
```bash
npm run build
npx cap sync android
```
…then Clean + Rebuild in Android Studio. Skipping this makes the app show old
files or the "not found" page.

---

## Always run the newest version (live mode)

To make the installed app always load the latest site (no rebuild needed for
every change), sync once with a live URL:

```bash
npm run build
CAP_LIVE_URL=https://kota-kings.lovable.app npx cap sync android
```
Windows PowerShell:
```powershell
$env:CAP_LIVE_URL="https://kota-kings.lovable.app"; npx cap sync android
```
Then Clean + Rebuild + Run in Android Studio. From now on the app pulls the
live site on every launch, so any change you publish appears instantly.

For local hot reload while coding, use your PC's LAN IP instead:
`CAP_LIVE_URL=http://192.168.x.x:8080` and run `npm run dev -- --host`.

### Back to a release build
Just sync **without** the variable — the `server` block disappears and the app
uses the bundled files again:
```bash
npm run build && npx cap sync android
```
Check `android/app/src/main/assets/capacitor.config.json` has no `"server"` key
before generating the Play Store bundle.
