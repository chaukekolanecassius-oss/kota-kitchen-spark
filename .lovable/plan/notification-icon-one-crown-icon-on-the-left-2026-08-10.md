# Notification icon: one crown icon, on the left

Today every push shows two icons: a grey generic circle on the left (Android's small icon) and your green crown on the right (the large icon). The goal is one icon only — your crown — sitting on the left.

## Why the left icon looks wrong today

Android draws the left icon from a **drawable baked into the installed app**, not from a URL. It is also forced to be a flat silhouette: Android strips all colour and keeps only the shape from the alpha channel. Nothing in the web code or the push payload can replace it with a full-colour image — the only fix is shipping a proper drawable inside the Android build and telling the push service to use it.

So the plan has two halves: the app side (new drawable) and the server side (payload changes).

## What will change

### 1. Add the crown as a native Android notification icon

Generate a white-on-transparent crown silhouette at the five Android densities and place them in the native project:

```text
android/app/src/main/res/drawable-mdpi/ic_stat_kota.png      24x24
android/app/src/main/res/drawable-hdpi/ic_stat_kota.png      36x36
android/app/src/main/res/drawable-xhdpi/ic_stat_kota.png     48x48
android/app/src/main/res/drawable-xxhdpi/ic_stat_kota.png    72x72
android/app/src/main/res/drawable-xxxhdpi/ic_stat_kota.png   96x96
```

The crown shape only — no green square, no "KOTA KINGS SA" wordmark. Text at 24px turns into mush and Android would render the green square as a solid white block. The green comes back via an accent colour instead (next step), so the notification still reads as your brand.

Also register the icon and brand tint as app defaults so it applies to every notification, including ones Android generates itself.

### 2. Point the push payload at that icon and drop the right-hand icon

In `supabase/functions/send-push-notification/index.ts`:

- Add `small_icon: "ic_stat_kota"` and `android_accent_color: "FF0F9B63"` to both OneSignal payloads.
- Remove `large_icon` so the right-side thumbnail disappears and only the left icon remains.
- Keep `chrome_web_icon` / `chrome_web_badge` for desktop and browser push, where the full-colour logo is allowed.

### 3. Redeploy and rebuild

Redeploy the edge function, then rebuild the Android app. The drawable only exists in the installed binary, so **the left icon will not change on phones running the current build** — it takes a new release for users to see it.

## Result

- Android app: single left-side white crown, tinted brand green, no thumbnail on the right.
- Browser/desktop push: full-colour crown logo, unchanged.

## Technical notes

- `small_icon` takes a resource *name* with no extension or path. A name that does not resolve makes Android silently fall back to the grey default, so the drawable must exist before the payload change ships.
- `android_accent_color` is `AARRGGBB`, alpha first — `FF0F9B63` is your brand green at full opacity.
- The `android/` folder is not currently in this project; it is created by `npx cap add android`. The drawables need to be added after that folder exists, and they survive `npx cap sync` because Capacitor does not overwrite `res/drawable-*`.
