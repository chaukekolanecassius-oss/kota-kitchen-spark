# Push Notifications Setup Guide

This app supports push notifications on both web (PWA) and native mobile platforms (iOS/Android via Median/Capacitor).

## Current Status

✅ **Web Push Notifications**: Fully configured and working
- Uses Web Push API with VAPID keys
- Service worker registered at `/sw.js`
- Notifications work in Chrome, Firefox, Edge (desktop and Android)

⚠️ **Native Push Notifications**: Partially configured
- Capacitor Push Notifications plugin installed
- Frontend code ready to handle native tokens
- **Requires Firebase Cloud Messaging (FCM) setup to send notifications**

## For Web (PWA)

Web push notifications are already working! The app uses:
- VAPID keys stored in Supabase secrets
- Service worker for background notifications
- Web Push protocol for delivery

No additional setup needed.

## For Native Mobile (Median/Capacitor)

### What's Already Done

1. ✅ Capacitor Push Notifications plugin installed
2. ✅ Frontend code handles native tokens
3. ✅ Permission requests working
4. ✅ Token registration saves to database
5. ✅ Notification listeners configured

### What's Missing - FCM Setup

To enable push notifications on native mobile apps, you need to:

#### 1. Set Up Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Create a new project or select existing one
3. Add your Android app (bundle ID: `app.lovable.f01bf97ca59f4efb8542869bc94f0305`)
4. Download `google-services.json` and place it in your Android project
5. For iOS, add your app and download `GoogleService-Info.plist`

#### 2. Get FCM Server Key

1. In Firebase Console, go to Project Settings > Cloud Messaging
2. Copy your **Server Key** (legacy) or **Service Account JSON**
3. Add it as a Supabase secret: `FCM_SERVER_KEY`

#### 3. Update Edge Function

The `send-push-notification` edge function currently logs that FCM is not configured. You need to:

1. Add FCM API integration to send notifications
2. Use the FCM server key to authenticate
3. Send to the native tokens stored with `native:` prefix

Example FCM API call:
```typescript
const FCM_SERVER_KEY = Deno.env.get('FCM_SERVER_KEY');

const response = await fetch('https://fcm.googleapis.com/fcm/send', {
  method: 'POST',
  headers: {
    'Authorization': `key=${FCM_SERVER_KEY}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    to: tokenFromDB, // Extract from native:TOKEN
    notification: {
      title: title,
      body: body,
      click_action: url,
    },
  }),
});
```

#### 4. Configure Capacitor

After Firebase setup, run:
```bash
npx cap sync
```

This syncs the Firebase config files to your native projects.

## Testing Push Notifications

### Web
1. Open the app in a browser
2. Allow notifications when prompted
3. Create a test order
4. You should receive a push notification

### Native (After FCM Setup)
1. Build and run the app: `npx cap run android` or `npx cap run ios`
2. Allow notifications when prompted
3. The app registers for push with FCM
4. Token is saved to database with `native:` prefix
5. When admins receive orders, notifications are sent via FCM

## Troubleshooting

### "FCM not configured" in logs
- This means native tokens were found but FCM setup is incomplete
- Follow the FCM setup steps above

### Notifications not appearing on Android
- Check FCM server key is correct
- Verify `google-services.json` is in the correct location
- Run `npx cap sync` after adding Firebase config

### Notifications not appearing on iOS
- Ensure push notification capability is enabled in Xcode
- Add `GoogleService-Info.plist` to iOS project
- Configure APNs in Firebase Console

## Database Schema

Push subscriptions are stored in `push_subscriptions` table:
- `user_id`: User who owns the subscription
- `endpoint`: Web endpoint or `native:FCM_TOKEN`
- `subscription`: Full subscription object (web) or `{token: FCM_TOKEN, type: 'native'}`

## Security Notes

- Web push uses VAPID keys (already configured)
- Native push requires FCM server key (needs setup)
- All subscriptions are tied to authenticated users
- Expired subscriptions are automatically cleaned up
