import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'co.median.android.mbxmrja',
  appName: 'Kota Kings',
  webDir: 'dist',
  plugins: {
    SplashScreen: {
      launchShowDuration: 0
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"]
    },
    OneSignal: {
      app_id: 'c56733e9-a917-4cdc-81dd-e53f22154a25'
    }
  },
  android: {
    allowMixedContent: true
  }
};

export default config;