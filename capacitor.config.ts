import { CapacitorConfig } from '@capacitor/cli';

// Set CAP_LIVE_URL to make the Android/iOS app load a live website instead of
// the bundled files. Examples:
//   CAP_LIVE_URL=https://kota-kings.lovable.app npx cap sync android   (always latest)
//   CAP_LIVE_URL=http://192.168.0.10:8080 npx cap sync android         (local dev, hot reload)
// Leave it unset for Play Store release builds (bundled `dist/`).
const liveUrl = process.env.CAP_LIVE_URL;

const config: CapacitorConfig = {
  // Keep the SAME package id as the current Play Store listing so this ships
  // as an update (reviews, installs and testing history are preserved).
  appId: 'co.median.android.mbxmrja',
  appName: 'Kota Kings SA',
  webDir: 'dist',
  ...(liveUrl ? { server: { url: liveUrl, cleartext: true } } : {}),

  android: {
    allowMixedContent: false,
    backgroundColor: '#0f9b63',
  },
  ios: {
    contentInset: 'never',
    backgroundColor: '#0f9b63',
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0,
      launchAutoHide: true,
      backgroundColor: '#0f9b63',
      showSpinner: false,
      androidSplashResourceName: 'splash',
      splashFullScreen: true,
      splashImmersive: true,
    },
    StatusBar: {
      overlaysWebView: true,
      backgroundColor: '#0f9b63',
      style: 'DARK',
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
  },
};

export default config;
