# Android notification icon (single crown, left side)

The push payload now asks Android for one icon only: the small (left) icon
`ic_stat_kota`, tinted brand green (`#0F9B63`). The right-hand thumbnail
(`large_icon` / FCM `image`) has been removed.

## The drawables

Ready-to-use white-on-transparent crown silhouettes live in this repo at:

```
android/app/src/main/res/drawable-mdpi/ic_stat_kota.png      24x24
android/app/src/main/res/drawable-hdpi/ic_stat_kota.png      36x36
android/app/src/main/res/drawable-xhdpi/ic_stat_kota.png     48x48
android/app/src/main/res/drawable-xxhdpi/ic_stat_kota.png    72x72
android/app/src/main/res/drawable-xxxhdpi/ic_stat_kota.png   96x96
```

Master artwork: `resources/android/ic_stat_kota_source.png`.

Android forces the small icon to a flat silhouette (it keeps only the alpha
channel), which is why these are the crown shape alone — no green square and no
wordmark. The green comes back through the accent colour.

## Steps after `npx cap add android`

If Capacitor recreates the `android/` folder, re-copy the drawables:

```bash
git checkout -- android/app/src/main/res/drawable-*/ic_stat_kota.png
npx cap sync android
```

Capacitor does not overwrite `res/drawable-*` on later syncs, so this is a
one-time step per platform add.

## Optional: make it the app-wide default

Add to `android/app/src/main/AndroidManifest.xml` inside `<application>`:

```xml
<meta-data android:name="com.google.firebase.messaging.default_notification_icon"
           android:resource="@drawable/ic_stat_kota" />
<meta-data android:name="com.google.firebase.messaging.default_notification_color"
           android:resource="@color/kota_green" />
```

And in `android/app/src/main/res/values/colors.xml`:

```xml
<color name="kota_green">#0F9B63</color>
```

## Important

The icon ships inside the installed APK. Phones running the current Play Store
build will keep showing the old grey icon until they install a new release.
