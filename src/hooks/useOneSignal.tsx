import { useState, useEffect } from 'react';
import { useAuth } from './useAuth';

declare global {
  interface Window {
    plugins?: {
      OneSignal?: any;
    };
    OneSignal?: any;
  }
}

export const useOneSignal = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<'granted' | 'denied' | 'default'>('default');
  const [pushToken, setPushToken] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    initializeOneSignal();
  }, []);

  useEffect(() => {
    if (isInitialized && user?.id) {
      setExternalUserId(user.id);
    }
  }, [isInitialized, user?.id]);

  const initializeOneSignal = async () => {
    try {
      // Check if OneSignal is available (Cordova/Capacitor plugin)
      const OneSignal = window.plugins?.OneSignal || window.OneSignal;
      
      if (!OneSignal) {
        console.log('OneSignal not available - not a wrapped app or OneSignal not loaded');
        setIsSupported(false);
        return;
      }

      console.log('OneSignal found, initializing...');
      setIsSupported(true);

      // Initialize OneSignal with your App ID
      OneSignal.setAppId('c56733e9-a917-4cdc-81dd-e53f22154a25');

      // Request notification permission
      OneSignal.promptForPushNotificationsWithUserResponse((accepted: boolean) => {
        console.log('User accepted notifications: ' + accepted);
        setPermission(accepted ? 'granted' : 'denied');
      });

      // Get push token
      OneSignal.getDeviceState((stateChanges: any) => {
        console.log('OneSignal device state:', stateChanges);
        if (stateChanges?.userId) {
          setPushToken(stateChanges.userId);
        }
        setPermission(stateChanges?.hasNotificationPermission ? 'granted' : 'denied');
      });

      // Handle notification received
      OneSignal.setNotificationWillShowInForegroundHandler((notificationReceivedEvent: any) => {
        console.log('Notification received:', notificationReceivedEvent);
        const notification = notificationReceivedEvent.getNotification();
        notificationReceivedEvent.complete(notification);
      });

      // Handle notification opened
      OneSignal.setNotificationOpenedHandler((openedEvent: any) => {
        console.log('Notification opened:', openedEvent);
        const notification = openedEvent.notification;
        
        // Navigate to orders page if notification contains order data
        if (notification.additionalData?.orderId) {
          window.location.hash = '/orders';
        }
      });

      setIsInitialized(true);
    } catch (error) {
      console.error('Error initializing OneSignal:', error);
      setIsSupported(false);
    }
  };

  const setExternalUserId = (userId: string) => {
    try {
      const OneSignal = window.plugins?.OneSignal || window.OneSignal;
      if (OneSignal) {
        OneSignal.setExternalUserId(userId);
        console.log('OneSignal external user ID set:', userId);
      }
    } catch (error) {
      console.error('Error setting OneSignal external user ID:', error);
    }
  };

  const requestPermission = async () => {
    try {
      const OneSignal = window.plugins?.OneSignal || window.OneSignal;
      if (!OneSignal) {
        throw new Error('OneSignal not available');
      }

      OneSignal.promptForPushNotificationsWithUserResponse((accepted: boolean) => {
        console.log('Permission response:', accepted);
        setPermission(accepted ? 'granted' : 'denied');
      });
    } catch (error) {
      console.error('Error requesting permission:', error);
      throw error;
    }
  };

  const unsubscribe = async () => {
    try {
      const OneSignal = window.plugins?.OneSignal || window.OneSignal;
      if (!OneSignal) {
        throw new Error('OneSignal not available');
      }

      OneSignal.disablePush(true);
      setPermission('denied');
      console.log('Unsubscribed from push notifications');
    } catch (error) {
      console.error('Error unsubscribing:', error);
      throw error;
    }
  };

  const resubscribe = async () => {
    try {
      const OneSignal = window.plugins?.OneSignal || window.OneSignal;
      if (!OneSignal) {
        throw new Error('OneSignal not available');
      }

      OneSignal.disablePush(false);
      await requestPermission();
      console.log('Resubscribed to push notifications');
    } catch (error) {
      console.error('Error resubscribing:', error);
      throw error;
    }
  };

  return {
    isInitialized,
    isSupported,
    permission,
    pushToken,
    requestPermission,
    unsubscribe,
    resubscribe,
    subscription: pushToken ? { endpoint: pushToken } : null
  };
};
