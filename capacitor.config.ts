import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // Keep the SAME package id as the current Play Store listing so this ships
  // as an update (reviews, installs and testing history are preserved).
  appId: 'co.median.android.mbxmrja',
  appName: 'Kota Kings SA',
  webDir: 'dist',
  // No `server` block on purpose: the app must load the local built files,
  // never a remote sandbox URL.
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
