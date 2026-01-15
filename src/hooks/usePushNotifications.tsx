import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { toast } from 'sonner';
import { useAuth } from './useAuth';
import { PushNotifications } from '@capacitor/push-notifications';
import { Capacitor } from '@capacitor/core';

export const usePushNotifications = () => {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [isSupported, setIsSupported] = useState<boolean | null>(null);
  const [isNative, setIsNative] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const initPushNotifications = async () => {
      try {
        // Robust native detection (covers remote URL builds)
        const platform = (Capacitor as any).getPlatform?.() ?? 'web';
        const native = Capacitor.isNativePlatform ? Capacitor.isNativePlatform() : platform !== 'web';
        console.log('Platform:', platform, 'isNativePlatform:', native);
        setIsNative(native);
        
        if (native) {
          // Native push notifications are supported
          console.log('Native environment detected - enabling push');
          setIsSupported(true);
          await checkNativePermission();
          return;
        }

        // Fallback probe: some Android WebViews with remote URLs may report web
        // Try calling the plugin directly; if it works, treat as native
        try {
          const probe = await PushNotifications.checkPermissions();
          console.log('Push plugin available via probe:', probe);
          setIsNative(true);
          setIsSupported(true);
          if (probe.receive === 'granted') setPermission('granted');
          else if (probe.receive === 'denied') setPermission('denied');
          else setPermission('default');
          return;
        } catch (probeErr) {
          console.log('Push plugin not available on this platform:', probeErr);
        }
        
        // Web push notifications disabled - only native supported
        console.log('Web push disabled - native only');
        setIsSupported(false);
      } catch (error) {
        console.error('Error initializing push notifications:', error);
        setIsSupported(false);
      }
    };
    
    initPushNotifications();
  }, []);

  const checkNativePermission = async () => {
    try {
      console.log('Checking native push permissions...');
      const result = await PushNotifications.checkPermissions();
      console.log('Native permission result:', result);
      
      // Map native permission to NotificationPermission
      if (result.receive === 'granted') {
        setPermission('granted');
      } else if (result.receive === 'denied') {
        setPermission('denied');
      } else {
        setPermission('default');
      }
    } catch (error) {
      console.error('Error checking native permissions:', error);
      // Default to 'default' permission on error
      setPermission('default');
    }
  };

  // Auto-subscribe if permission already granted (native only)
  useEffect(() => {
    const ensureSubscribed = async () => {
      if (isSupported !== true) return;
      if (permission !== 'granted') return;
      if (!isNative) return; // Skip web push
      
      await setupNativePush();
    };
    ensureSubscribed();
  }, [isSupported, permission, user, isNative]);

  const setupNativePush = async () => {
    if (!user) return;

    try {
      // Add listeners for native push notifications
      await PushNotifications.addListener('registration', async (token) => {
        console.log('Native push registration success:', token.value);
        
        // Save the FCM token to database
        await supabase.functions.invoke('save-push-subscription', {
          body: {
            userId: user.id,
            subscription: { token: token.value, type: 'native' },
            endpoint: `native:${token.value}`,
          },
        });
      });

      await PushNotifications.addListener('registrationError', (error) => {
        console.error('Native push registration error:', error);
        toast.error('Failed to register for push notifications');
      });

      await PushNotifications.addListener('pushNotificationReceived', (notification) => {
        console.log('Push notification received:', notification);
        // Show brief popup notification in foreground
        toast(notification.title || 'Notification', {
          description: notification.body,
          duration: 3000,
        });
      });

      await PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
        console.log('Push notification action performed:', notification);
        // Navigate to orders page when notification is tapped
        window.location.hash = '/orders';
      });

      // Register for push notifications
      await PushNotifications.register();
    } catch (error) {
      console.error('Error setting up native push:', error);
    }
  };

  const requestPermission = async () => {
    if (!isNative) {
      toast.error('Push notifications are only supported in the native app');
      return false;
    }

    if (isSupported !== true) {
      toast.error('Push notifications are not supported on this device');
      return false;
    }

    try {
      // Request native permissions
      const result = await PushNotifications.requestPermissions();
      const granted = result.receive === 'granted';
      setPermission(granted ? 'granted' : 'denied');
      
      if (granted) {
        toast.success('Notifications enabled successfully!');
        await setupNativePush();
        return true;
      } else {
        toast.error('Notification permission denied');
        return false;
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      toast.error('Failed to request notification permission');
      return false;
    }
  };

  const unsubscribe = async () => {
    if (!isNative) return;
    
    try {
      await PushNotifications.removeAllListeners();
      
      if (user) {
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('user_id', user.id)
          .like('endpoint', 'native:%');
      }
      
      setPermission('default');
      toast.success('Push notifications disabled');
    } catch (error) {
      console.error('Error unsubscribing from native push:', error);
      toast.error('Failed to disable push notifications');
    }
  };

  return {
    permission,
    subscription,
    isSupported,
    isNative,
    requestPermission,
    unsubscribe,
  };
};
