import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.f01bf97ca59f4efb8542869bc94f0305',
  appName: 'kota-kitchen-spark',
  webDir: 'dist',
  server: {
    url: 'https://f01bf97c-a59f-4efb-8542-869bc94f0305.lovableproject.com?forceHideBadge=true',
    cleartext: true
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