import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';

declare global {
  interface Window {
    OneSignalDeferred?: Array<(OneSignal: any) => void>;
    OneSignal?: any;
  }
}

const ONESIGNAL_APP_ID = 'a5e7fc0f-4d5c-495d-8a74-d4e91e36976e'; // From your secrets

export const OneSignalInit = () => {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) return;

    // Load OneSignal SDK
    const script = document.createElement('script');
    script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
    script.async = true;
    document.head.appendChild(script);

    // Initialize OneSignal
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function(OneSignal) {
      try {
        await OneSignal.init({
          appId: ONESIGNAL_APP_ID,
          allowLocalhostAsSecureOrigin: true,
          notifyButton: {
            enable: false, // We'll handle our own UI
          },
        });

        // Set external user ID for better targeting
        await OneSignal.login(user.id);

        // Get player ID and save to database
        const playerId = await OneSignal.User.PushSubscription.id;
        
        if (playerId) {
          console.log('OneSignal Player ID:', playerId);
          
          // Save to database
          const { error } = await supabase
            .from('profiles')
            .update({ onesignal_player_id: playerId })
            .eq('user_id', user.id);

          if (error) {
            console.error('Error saving OneSignal player ID:', error);
          } else {
            console.log('OneSignal player ID saved successfully');
          }
        }

        // Request notification permission
        const permission = await OneSignal.Notifications.permission;
        if (!permission) {
          await OneSignal.Notifications.requestPermission();
        }
      } catch (error) {
        console.error('OneSignal initialization error:', error);
      }
    });

    return () => {
      // Cleanup script on unmount
      const scripts = document.querySelectorAll('script[src*="OneSignalSDK"]');
      scripts.forEach(s => s.remove());
    };
  }, [user]);

  return null; // This component doesn't render anything
};
