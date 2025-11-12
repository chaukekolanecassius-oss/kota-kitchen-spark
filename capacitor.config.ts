import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'co.median.android.bnajxop',
  appName: 'Kota Kings',
  webDir: 'dist',
  server: {
    url: 'https://www.gsv-kotahub.online',
    cleartext: true,
    allowNavigation: ['www.gsv-kotahub.online', 'gsv-kotahub.online']
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"]
    }
  }
};

export default config;