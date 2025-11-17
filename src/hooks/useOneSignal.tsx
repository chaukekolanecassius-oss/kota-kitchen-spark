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
      if (!Capacitor.isNativePlatform()) {
        console.log('OneSignal: Not on native platform, skipping initialization');
        return;
      }

      try {
        // Wait for Cordova to be ready
        if (!window.plugins?.OneSignal) {
          console.log('OneSignal: Plugin not available yet, waiting...');
          setTimeout(initOneSignal, 500);
          return;
        }

        const OneSignal = window.plugins.OneSignal;

        console.log('OneSignal: Initializing with app ID from environment');
        
        // Initialize OneSignal
        OneSignal.setAppId(import.meta.env.VITE_ONESIGNAL_APP_ID || '496e04a7-26ee-4881-803f-b6d9be531872');
        
        // Prompt for push notification permission
        OneSignal.promptForPushNotificationsWithUserResponse((accepted: boolean) => {
          console.log('OneSignal: User accepted notifications:', accepted);
        });

        // Get player ID and save to database
        OneSignal.getDeviceState((state: any) => {
          console.log('OneSignal: Device state:', state);
          if (state.userId) {
            setPlayerId(state.userId);
            savePlayerIdToDatabase(state.userId);
          }
        });

        // Listen for subscription changes
        OneSignal.addSubscriptionObserver((state: any) => {
          console.log('OneSignal: Subscription state changed:', state);
          if (state.to.userId) {
            setPlayerId(state.to.userId);
            savePlayerIdToDatabase(state.to.userId);
          }
        });

        // Handle notification opened
        OneSignal.setNotificationOpenedHandler((jsonData: any) => {
          console.log('OneSignal: Notification opened:', jsonData);
          // Navigate to orders page if notification contains order data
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
        
        // Save to push_subscriptions table with onesignal: prefix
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
  }, [user]);

  return {
    isInitialized,
    playerId,
  };
};
