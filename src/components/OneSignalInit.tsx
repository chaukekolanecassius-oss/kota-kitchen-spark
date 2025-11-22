import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { useToast } from '@/hooks/use-toast';
import { Capacitor } from '@capacitor/core';

declare global {
  interface Window {
    OneSignalDeferred?: Array<(OneSignal: any) => void>;
    OneSignal?: any;
  }
}

const ONESIGNAL_APP_ID = import.meta.env.VITE_ONESIGNAL_APP_ID;

export const OneSignalInit = () => {
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    // OneSignal Web SDK only works on web, not in native apps
    if (Capacitor.isNativePlatform()) {
      console.log('[OneSignal] Native platform detected, skipping web SDK initialization');
      console.log('[OneSignal] Native push notifications are handled by AutoPushNotifications component');
      return;
    }

    if (!user) {
      console.log('[OneSignal] No user logged in, skipping initialization');
      return;
    }

    console.log('[OneSignal] Starting initialization for user:', user.id);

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
          // Save to database
          const { error } = await supabase
            .from('profiles')
            .update({ onesignal_player_id: playerId })
            .eq('user_id', user.id);

          if (error) {
            console.error('[OneSignal] Error saving player ID to database:', error);
          } else {
            console.log('[OneSignal] Player ID saved successfully to database');
            toast({
              title: "Push Notifications Enabled",
              description: "You'll receive order updates via OneSignal",
            });
          }
        } else {
          console.warn('[OneSignal] No player ID available - user may have denied permission');
        }

        // Listen for subscription changes
        OneSignal.User.PushSubscription.addEventListener('change', async (event: any) => {
          console.log('[OneSignal] Subscription changed:', event);
          if (event.current.id) {
            const { error } = await supabase
              .from('profiles')
              .update({ onesignal_player_id: event.current.id })
              .eq('user_id', user.id);
            
            if (error) {
              console.error('[OneSignal] Error updating player ID:', error);
            } else {
              console.log('[OneSignal] Updated player ID:', event.current.id);
            }
          }
        });

      } catch (error) {
        console.error('[OneSignal] Initialization error:', error);
      }
    });

    return () => {
      console.log('[OneSignal] Component unmounting');
    };
  }, [user, toast]);

  return null;
};
