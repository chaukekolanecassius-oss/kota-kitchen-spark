import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';

export const usePWAInstalled = () => {
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if app is running in standalone mode (installed PWA)
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches;
    // iOS Safari check
    const isIOSStandalone = (window.navigator as any).standalone === true;
    // Check if running as native Capacitor app
    const isNativeApp = Capacitor.isNativePlatform();
    
    setIsInstalled(isStandalone || isIOSStandalone || isNativeApp);
  }, []);

  return isInstalled;
};
