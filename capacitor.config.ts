import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.f01bf97ca59f4efb8542869bc94f0305',
  appName: 'kota-kings',
  webDir: 'dist',
  server: {
    url: 'https://f01bf97c-a59f-4efb-8542-869bc94f0305.lovableproject.com?forceHideBadge=true',
    cleartext: true
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 0
    },
    StatusBar: {
      overlaysWebView: true,
      backgroundColor: '#0f9b63',
      style: 'DARK'
    },
    PushNotifications: {
      presentationOptions: ["badge", "sound", "alert"]
    }
  }
};

export default config;