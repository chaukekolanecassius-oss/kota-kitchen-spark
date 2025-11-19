# OneSignal Push Notifications Setup Guide

## ✅ What Has Been Done

All push notification code has been integrated into your Kota Kings app:

1. **OneSignal SDK Integrated** - Added `onesignal-cordova-plugin`
2. **Capacitor Configuration Updated** - Updated `capacitor.config.ts` with:
   - Correct App ID: `co.median.android.mbxmrja`
   - OneSignal App ID: `c56733e9-a917-4cdc-81dd-e53f22154a25`
3. **OneSignal Hook Created** - New `useOneSignal.tsx` hook for OneSignal integration
4. **Push Notifications Hook Updated** - `usePushNotifications.tsx` now detects and uses OneSignal when available
5. **Environment Variables** - Added `VITE_ONESIGNAL_APP_ID` to `.env`
6. **Settings Page** - Will now correctly detect OneSignal support

## 📱 For Median Wrapper Users

If you're using **Median** to wrap your app:

### Step 1: Median Dashboard Configuration

1. Go to your Median dashboard
2. Navigate to **Push Notifications** settings
3. Enable **OneSignal** integration
4. Enter your OneSignal App ID: `c56733e9-a917-4cdc-81dd-e53f22154a25`
5. Save the configuration

### Step 2: Rebuild Your App

1. Export your Lovable project to GitHub (if not already done)
2. In Median dashboard, trigger a new build
3. Download the new APK/AAB file
4. The app will now have OneSignal properly integrated

### Step 3: Test Push Notifications

1. Install the new build on your device
2. Open the app and go to **Settings**
3. The "Push notifications are not supported" message should be gone
4. Enable push notifications
5. Send a test notification from OneSignal dashboard

## 🔧 For Direct Capacitor Build Users

If you're building directly with Capacitor (not using Median):

### Step 1: Export to GitHub

```bash
# In Lovable, click "Export to GitHub"
# Then clone your repository
git clone <your-repo-url>
cd <your-repo>
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Add Android Platform

```bash
npx cap add android
```

### Step 4: Install OneSignal Plugin

```bash
npm install onesignal-cordova-plugin
npx cap sync
```

### Step 5: Configure Android

Open `android/app/src/main/AndroidManifest.xml` and ensure you have:

```xml
<!-- Add before the <application> tag -->
<uses-permission android:name="android.permission.POST_NOTIFICATIONS"/>
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.RECEIVE" />

<application
    ...
    android:allowBackup="true">
    
    <!-- OneSignal will be auto-configured by the plugin -->
    
</application>
```

### Step 6: Build

```bash
npm run build
npx cap sync
npx cap open android
```

Then in Android Studio:
1. Build → Generate Signed Bundle / APK
2. Choose **Android App Bundle**
3. Sign with your keystore
4. Upload to Google Play

## 🧪 Testing

### Test in OneSignal Dashboard:

1. Go to https://app.onesignal.com
2. Select your app (c56733e9-a917-4cdc-81dd-e53f22154a25)
3. Go to **Messages** → **New Push**
4. Create a test message
5. Send to **All Users** or specific user ID

### Test in Your App:

1. Open app → Go to Settings
2. You should see "Push Notifications" toggle enabled
3. Toggle it ON
4. Send a test notification from OneSignal
5. You should receive it on your device

## 🔍 Troubleshooting

### Issue: Still shows "not supported"

**Solution**: Make sure you're using the **Median-wrapped** build or a direct Capacitor build. The web version won't show OneSignal as supported.

### Issue: Notifications not received

**Solutions**:
1. Check Android notification permissions are granted
2. Verify OneSignal App ID in Median dashboard
3. Check OneSignal dashboard → Settings → Platforms → Google Android (FCM) is configured
4. Ensure Firebase Cloud Messaging (FCM) Server Key is added in OneSignal

### Issue: Build fails

**Solution**: Run these commands:
```bash
npm install
npx cap sync android
npx cap update android
```

## 📊 How It Works

1. **App Startup**: `useOneSignal` hook initializes OneSignal SDK
2. **Detection**: Checks if OneSignal is available (Median/Capacitor wrapped)
3. **Fallback**: If OneSignal not found, falls back to Capacitor/Web push
4. **User Settings**: Settings page detects which push system is available
5. **Notifications**: OneSignal handles all push notification delivery

## 🎯 Next Steps

1. Test notifications work on device
2. Set up notification triggers in OneSignal dashboard
3. Configure automated notifications for:
   - Order status updates
   - Promotional offers
   - Delivery updates

## 📞 Support

- OneSignal Docs: https://documentation.onesignal.com/
- Median Support: https://median.co/support
- Capacitor Docs: https://capacitorjs.com/docs
