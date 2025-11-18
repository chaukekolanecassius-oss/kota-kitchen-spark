import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { useAuth } from './useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';

declare global {
  interface Window {
    plugins?: {
      OneSignal?: any;
    };
  }
}

export const useOneSignal = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    const initOneSignal = async () => {
      console.log('OneSignal: Platform check - isNative:', Capacitor.isNativePlatform(), 'platform:', Capacitor.getPlatform());
      
      if (!Capacitor.isNativePlatform()) {
        console.log('OneSignal: Not on native platform, skipping initialization');
        return;
      }

      try {
        // Wait for device ready event
        document.addEventListener('deviceready', () => {
          console.log('OneSignal: Device ready event fired');
          initializeOneSignal();
        }, false);

        // Fallback: try to initialize after a delay
        setTimeout(() => {
          if (!isInitialized) {
            console.log('OneSignal: Fallback initialization attempt');
            initializeOneSignal();
          }
        }, 2000);
      } catch (error) {
        console.error('OneSignal: Setup error:', error);
      }
    };

    const initializeOneSignal = () => {
      try {
        console.log('OneSignal: Checking for plugin availability');
        console.log('OneSignal: window.plugins exists:', !!window.plugins);
        console.log('OneSignal: window.plugins.OneSignal exists:', !!window.plugins?.OneSignal);

        if (!window.plugins?.OneSignal) {
          console.error('OneSignal: Plugin not available - ensure onesignal-cordova-plugin is installed');
          return;
        }

        const OneSignal = window.plugins.OneSignal;
        const appId = import.meta.env.VITE_ONESIGNAL_APP_ID || '496e04a7-26ee-4881-803f-b6d9be531872';

        console.log('OneSignal: Starting initialization with app ID:', appId);
        
        // Set log level for debugging
        OneSignal.setLogLevel(6, 0); // Verbose logging
        
        // Initialize OneSignal with app ID
        OneSignal.setAppId(appId);
        console.log('OneSignal: App ID set');
        
        // Prompt for push notification permission
        OneSignal.promptForPushNotificationsWithUserResponse((accepted: boolean) => {
          console.log('OneSignal: User accepted notifications:', accepted);
        });

        // Get device state and player ID
        OneSignal.getDeviceState((state: any) => {
          console.log('OneSignal: Device state received:', state);
          if (state && state.userId) {
            console.log('OneSignal: Player ID:', state.userId);
            setPlayerId(state.userId);
            savePlayerIdToDatabase(state.userId);
          } else {
            console.log('OneSignal: No player ID in device state');
          }
        });

        // Listen for subscription changes
        OneSignal.addSubscriptionObserver((state: any) => {
          console.log('OneSignal: Subscription state changed:', state);
          if (state?.to?.userId) {
            setPlayerId(state.to.userId);
            savePlayerIdToDatabase(state.to.userId);
          }
        });

        // Handle notification opened
        OneSignal.setNotificationOpenedHandler((jsonData: any) => {
          console.log('OneSignal: Notification opened:', jsonData);
          if (jsonData.notification?.additionalData?.type === 'order') {
            window.location.href = '/orders';
          }
        });

        setIsInitialized(true);
        console.log('OneSignal: Initialization complete');
      } catch (error) {
        console.error('OneSignal: Initialization error:', error);
      }
    };

    const savePlayerIdToDatabase = async (playerId: string) => {
      if (!user) {
        console.log('OneSignal: No user logged in, skipping database save');
        return;
      }

      try {
        console.log('OneSignal: Saving player ID to database:', playerId);
        
        const { error } = await supabase
          .from('push_subscriptions')
          .upsert({
            user_id: user.id,
            endpoint: `onesignal:${playerId}`,
            p256dh: 'onesignal',
            auth: 'onesignal',
          }, {
            onConflict: 'endpoint'
          });

        if (error) {
          console.error('OneSignal: Error saving to database:', error);
        } else {
          console.log('OneSignal: Successfully saved player ID to database');
        }
      } catch (error) {
        console.error('OneSignal: Database save error:', error);
      }
    };

    initOneSignal();
  }, [user, isInitialized]);

  return {
    isInitialized,
    playerId,
  };
};
