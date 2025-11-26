# Android Native Push Notifications Setup

Your app now supports native Android push notifications via OneSignal! The code is ready, but you need to configure your native Android project.

## Current Status

✅ **Frontend Code**: Ready and integrated
✅ **Backend**: OneSignal configured and working
✅ **OneSignal Account**: App ID `c56733e9-a917-4cdc-81dd-e53f22154a25`

## Setup Steps for Native Android

### 1. Export and Sync Project

First, transfer your project to GitHub and pull it locally:

```bash
# In your local project directory
git pull
npm install
npm run build
```

### 2. Add Android Platform

If you haven't already added the Android platform:

```bash
npx cap add android
```

### 3. Install OneSignal Native Plugin

The OneSignal Cordova plugin is already in package.json, but you need to sync it:

```bash
npx cap sync android
```

### 4. Configure Android Project

Open your Android project in Android Studio:

```bash
npx cap open android
```

### 5. Add OneSignal Configuration

In `android/app/build.gradle`, verify the OneSignal plugin is applied:

```gradle
plugins {
    id 'com.android.application'
    id 'com.onesignal.androidsdk.onesignal-gradle-plugin' version '0.14.0'
}
```

### 6. Update AndroidManifest.xml

In `android/app/src/main/AndroidManifest.xml`, add (if not already present):

```xml
<meta-data
    android:name="onesignal_app_id"
    android:value="c56733e9-a917-4cdc-81dd-e53f22154a25" />
```

### 7. Build and Test

Build your Android app:

```bash
npx cap run android
```

### 8. Test Push Notifications

1. Launch the app on your Android device/emulator
2. Login to your account
3. Grant notification permissions when prompted
4. Your device should automatically register with OneSignal
5. Test by placing an order - you should receive a push notification!

## How It Works

1. **Web/PWA**: Uses OneSignal Web SDK (works in Chrome, Firefox, Edge)
2. **Native Android**: Uses OneSignal Cordova Plugin via Capacitor
3. **Backend**: Edge function sends to OneSignal API
4. **Automatic Detection**: App detects if running native or web and uses appropriate SDK

## Troubleshooting

### No notifications appearing
- Check notification permissions in Android Settings
- Verify OneSignal App ID in AndroidManifest.xml
- Check Logcat for OneSignal logs: `adb logcat | grep OneSignal`

### Player ID not saving
- Check console logs for errors
- Verify user is logged in when app starts
- Check database `profiles` table for `onesignal_player_id`

### Build fails
- Run `npx cap sync android` after any plugin changes
- Clean build: `cd android && ./gradlew clean`
- Rebuild: `npx cap run android`

## Testing Without Building

You can test push notifications on web/PWA without building the Android app:

1. Open your app in Chrome on Android
2. Login to your account
3. Allow notifications when prompted
4. Place a test order
5. You should receive a push notification in the browser

## OneSignal Dashboard

To view delivery statistics and test notifications, login to OneSignal:
- Dashboard: https://onesignal.com/
- Your App ID: `c56733e9-a917-4cdc-81dd-e53f22154a25`

## Need Help?

- [OneSignal Android Setup](https://documentation.onesignal.com/docs/capacitor-sdk-setup)
- [Capacitor Android Docs](https://capacitorjs.com/docs/android)
- Check console logs in your app for detailed error messages
