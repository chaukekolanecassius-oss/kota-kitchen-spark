import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { useToast } from '@/hooks/use-toast';
import { Capacitor } from '@capacitor/core';

declare global {
  interface Window {
    OneSignalDeferred?: Array<(OneSignal: any) => void>;
    OneSignal?: any;
    plugins?: any;
  }
}

const ONESIGNAL_APP_ID = import.meta.env.VITE_ONESIGNAL_APP_ID;

export const OneSignalInit = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    if (!user) {
      console.log('[OneSignal] No user logged in, skipping initialization');
      return;
    }

    console.log('[OneSignal] Starting initialization for user:', user.id);

    const isNative = Capacitor.isNativePlatform();
    console.log('[OneSignal] Platform:', isNative ? 'Native' : 'Web');

    if (isNative) {
      // Native Capacitor initialization
      initNativeOneSignal();
    } else {
      // Web initialization
      initWebOneSignal();
    }

    return () => {
      console.log('[OneSignal] Component unmounting');
    };
  }, [user, toast]);

  const initNativeOneSignal = async () => {
    try {
      // Wait for OneSignal Cordova plugin to be ready
      if (!window.plugins?.OneSignal) {
        console.error('[OneSignal] Native plugin not found');
        return;
      }

      const OneSignal = window.plugins.OneSignal;
      
      console.log('[OneSignal] Initializing native OneSignal...');
      
      // Initialize with app ID
      OneSignal.setAppId(ONESIGNAL_APP_ID);
      
      // Set external user ID
      OneSignal.setExternalUserId(user.id);
      
      // Prompt for push permission
      OneSignal.promptForPushNotificationsWithUserResponse((accepted: boolean) => {
        console.log('[OneSignal] Push permission:', accepted);
      });
      
      // Get player ID
      OneSignal.getDeviceState((deviceState: any) => {
        console.log('[OneSignal] Device state:', deviceState);
        if (deviceState.userId) {
          savePlayerIdToDatabase(deviceState.userId);
          toast({
            title: "Push Notifications Enabled",
            description: "You'll receive order updates",
          });
        }
      });

      // Listen for player ID changes
      OneSignal.addSubscriptionObserver((state: any) => {
        console.log('[OneSignal] Subscription changed:', state);
        if (state.to?.userId) {
          savePlayerIdToDatabase(state.to.userId);
        }
      });

    } catch (error) {
      console.error('[OneSignal] Native initialization error:', error);
    }
  };

  const initWebOneSignal = () => {
    // Check if script already exists
    const existingScript = document.querySelector('script[src*="OneSignalSDK"]');
    if (existingScript) {
      console.log('[OneSignal] SDK script already loaded');
      return;
    }

    // Load OneSignal SDK
    const script = document.createElement('script');
    script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
    script.async = true;
    
    script.onload = () => {
      console.log('[OneSignal] SDK script loaded successfully');
    };
    
    script.onerror = (error) => {
      console.error('[OneSignal] Failed to load SDK script:', error);
    };
    
    document.head.appendChild(script);

    // Initialize OneSignal
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function(OneSignal) {
      try {
        console.log('[OneSignal] Initializing OneSignal...');
        
        await OneSignal.init({
          appId: ONESIGNAL_APP_ID,
          allowLocalhostAsSecureOrigin: true,
          notifyButton: {
            enable: false,
          },
        });

        console.log('[OneSignal] OneSignal initialized successfully');

        // Set external user ID
        try {
          await OneSignal.login(user.id);
          console.log('[OneSignal] User logged in:', user.id);
        } catch (loginError) {
          console.error('[OneSignal] Login error:', loginError);
        }

        // Request notification permission first
        console.log('[OneSignal] Checking notification permission...');
        const hasPermission = await OneSignal.Notifications.permission;
        
        if (!hasPermission) {
          console.log('[OneSignal] Requesting notification permission...');
          const granted = await OneSignal.Notifications.requestPermission();
          console.log('[OneSignal] Permission granted:', granted);
        } else {
          console.log('[OneSignal] Permission already granted');
        }

        // Wait a moment for subscription to complete
        await new Promise(resolve => setTimeout(resolve, 1000));

        // Get player ID
        const playerId = await OneSignal.User.PushSubscription.id;
        console.log('[OneSignal] Player ID retrieved:', playerId);
        
        if (playerId) {
          savePlayerIdToDatabase(playerId);
          toast({
            title: "Push Notifications Enabled",
            description: "You'll receive order updates via OneSignal",
          });
        } else {
          console.warn('[OneSignal] No player ID available - user may have denied permission');
        }

        // Listen for subscription changes
        OneSignal.User.PushSubscription.addEventListener('change', async (event: any) => {
          console.log('[OneSignal] Subscription changed:', event);
          if (event.current.id) {
            savePlayerIdToDatabase(event.current.id);
          }
        });

      } catch (error) {
        console.error('[OneSignal] Initialization error:', error);
      }
    });
  };

  const savePlayerIdToDatabase = async (playerId: string) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ onesignal_player_id: playerId })
        .eq('user_id', user.id);

      if (error) {
        console.error('[OneSignal] Error saving player ID to database:', error);
      } else {
        console.log('[OneSignal] Player ID saved successfully to database');
      }
    } catch (error) {
      console.error('[OneSignal] Error saving player ID:', error);
    }
  };

  return null;
};
