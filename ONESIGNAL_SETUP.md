# OneSignal Android Push Notifications Setup

This project is now integrated with OneSignal for Android push notifications.

## Configuration Complete ✅

- OneSignal Capacitor plugin installed: `onesignal-cordova-plugin`
- App ID configured: `496e04a7-26ee-4881-803f-b6d9be531872`
- REST API Key stored as secret: `ONESIGNAL_REST_API_KEY`
- Frontend hooks and components created
- Backend edge function updated to send via OneSignal API

## How It Works

### Frontend (Native App)
1. **AutoOneSignal Component**: Automatically initializes OneSignal when app launches on native platform
2. **useOneSignal Hook**: 
   - Initializes OneSignal SDK with your App ID
   - Requests notification permissions from user
   - Saves player IDs to database with `onesignal:` prefix
   - Listens for notification opens and navigates to orders page

### Backend (Edge Functions)
The `send-push-notification` edge function now supports three types of subscriptions:
- **Web Push**: Browser notifications (VAPID)
- **Native FCM**: Firebase Cloud Messaging for native apps
- **OneSignal**: OneSignal API for Android notifications

When sending notifications to admins or users, the function automatically detects OneSignal subscriptions and sends via OneSignal API.

## Next Steps for Native Deployment

To test on an Android device:

1. **Export to GitHub**
   - Click "Export to Github" button in Lovable
   - Git pull the project to your local machine

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Add Android Platform**
   ```bash
   npx cap add android
   ```

4. **Configure OneSignal in Android**
   
   Add to `android/app/build.gradle`:
   ```gradle
   buildscript {
       repositories {
           google()
           mavenCentral()
       }
       dependencies {
           classpath 'com.onesignal:onesignal-gradle-plugin:0.14.0'
       }
   }
   
   apply plugin: 'com.onesignal.androidsdk.onesignal-gradle-plugin'
   ```

5. **Sync Capacitor**
   ```bash
   npm run build
   npx cap sync
   ```

6. **Run on Device/Emulator**
   ```bash
   npx cap run android
   ```

## Testing Push Notifications

### From OneSignal Dashboard
1. Go to [OneSignal Dashboard](https://onesignal.com/)
2. Select your app
3. Click "Messages" > "New Push"
4. Send test notification to your device

### From Your App
When an admin receives a new order, they automatically get a push notification via OneSignal if they're on Android.

## Database Schema

Push subscriptions are stored in `push_subscriptions` table:
- OneSignal subscriptions have endpoint format: `onesignal:PLAYER_ID`
- The edge function automatically detects and routes to OneSignal API
- Invalid player IDs are automatically cleaned up

## Troubleshooting

### Notifications Not Appearing
1. Check that OneSignal plugin initialized: Look for "OneSignal: Initialization complete" in logs
2. Verify player ID was saved: Check `push_subscriptions` table for entries with `onesignal:` prefix
3. Ensure notification permissions granted: Check Android app settings
4. Verify API key is correct in Supabase secrets

### Player ID Not Saving
1. Make sure user is logged in when app launches
2. Check console logs for any errors during OneSignal initialization
3. Verify Capacitor is detecting native platform correctly

### Build Issues
1. Make sure you ran `npx cap sync` after building
2. Clean and rebuild: `cd android && ./gradlew clean && cd ..`
3. Check that OneSignal Gradle plugin is correctly configured

## Important Notes

- OneSignal only works on **native Android/iOS apps**, not in browser
- The web version will continue using Web Push (VAPID)
- You can send to both web and OneSignal users simultaneously
- Edge functions are deployed automatically - no manual deployment needed
- Hot reload works for development: app connects to Lovable sandbox URL

## Resources

- [OneSignal Android Setup](https://documentation.onesignal.com/docs/cordova-sdk-setup)
- [Capacitor Push Notifications](https://capacitorjs.com/docs/guides/push-notifications-firebase)
- [OneSignal API Reference](https://documentation.onesignal.com/reference)
