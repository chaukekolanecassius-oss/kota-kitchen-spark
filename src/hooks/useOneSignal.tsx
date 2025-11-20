import { useEffect, useState } from 'react';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';

declare global {
  interface Window {
    OneSignal: any;
  }
}

const ONESIGNAL_APP_ID = 'c56733e9-a917-4cdc-81dd-e53f22154a25';

export const useOneSignal = () => {
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    // Initialize OneSignal
    const initOneSignal = async () => {
      if (typeof window === 'undefined' || !window.OneSignal) {
        console.log('OneSignal not available in this environment');
        return;
      }

      try {
        await window.OneSignal.init({
          appId: ONESIGNAL_APP_ID,
          allowLocalhostAsSecureOrigin: true,
        });

        setIsInitialized(true);

        // Get player ID
        const id = await window.OneSignal.getUserId();
        if (id) {
          console.log('OneSignal Player ID:', id);
          setPlayerId(id);
          
          // Store in localStorage for easy access
          localStorage.setItem('onesignal_player_id', id);
        }

        // Listen for subscription changes
        window.OneSignal.on('subscriptionChange', async (isSubscribed: boolean) => {
          console.log('OneSignal subscription changed:', isSubscribed);
          if (isSubscribed) {
            const newId = await window.OneSignal.getUserId();
            if (newId) {
              setPlayerId(newId);
              localStorage.setItem('onesignal_player_id', newId);
            }
          }
        });
      } catch (error) {
        console.error('Error initializing OneSignal:', error);
      }
    };

    // Load OneSignal SDK
    if (!document.getElementById('onesignal-sdk')) {
      const script = document.createElement('script');
      script.id = 'onesignal-sdk';
      script.src = 'https://cdn.onesignal.com/sdks/OneSignalSDK.js';
      script.async = true;
      script.onload = () => initOneSignal();
      document.head.appendChild(script);
    } else if (window.OneSignal) {
      initOneSignal();
    }
  }, []);

  const requestPermission = async () => {
    if (!window.OneSignal || !isInitialized) {
      console.error('OneSignal not initialized');
      return false;
    }

    try {
      await window.OneSignal.showNativePrompt();
      const id = await window.OneSignal.getUserId();
      if (id) {
        setPlayerId(id);
        localStorage.setItem('onesignal_player_id', id);
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error requesting OneSignal permission:', error);
      return false;
    }
  };

  const getPlayerId = () => {
    return playerId || localStorage.getItem('onesignal_player_id');
  };

  return {
    playerId: getPlayerId(),
    isInitialized,
    requestPermission,
    getPlayerId,
  };
};
