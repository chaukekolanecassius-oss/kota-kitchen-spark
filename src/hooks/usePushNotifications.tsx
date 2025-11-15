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
        console.log('🔔 Initializing push notifications...');
        console.log('User Agent:', navigator.userAgent);
        
        // Robust native detection (covers remote URL builds)
        const platform = (Capacitor as any).getPlatform?.() ?? 'web';
        const native = Capacitor.isNativePlatform ? Capacitor.isNativePlatform() : platform !== 'web';
        console.log('Platform:', platform, 'isNativePlatform:', native);
        setIsNative(native);
        
        if (native) {
          // Native push notifications are supported
          console.log('✅ Native environment detected - enabling push');
          setIsSupported(true);
          await checkNativePermission();
          return;
        }

        // Fallback probe: some Android WebViews with remote URLs may report web
        // Try calling the plugin directly; if it works, treat as native
        try {
          const probe = await PushNotifications.checkPermissions();
          console.log('✅ Push plugin available via probe:', probe);
          setIsNative(true);
          setIsSupported(true);
          if (probe.receive === 'granted') setPermission('granted');
          else if (probe.receive === 'denied') setPermission('denied');
          else setPermission('default');
          return;
        } catch (probeErr) {
          console.log('ℹ️ Push plugin not available on web platform');
        }
        
        // Check if web push notifications are supported
        // More comprehensive check for mobile browsers
        const hasServiceWorker = 'serviceWorker' in navigator;
        const hasPushManager = 'PushManager' in window;
        const hasNotification = 'Notification' in window;
        
        console.log('🔍 Web push feature detection:', {
          serviceWorker: hasServiceWorker,
          pushManager: hasPushManager,
          notification: hasNotification,
          secure: window.isSecureContext,
        });
        
        const supported = hasServiceWorker && hasPushManager && hasNotification && window.isSecureContext;
        console.log(supported ? '✅ Web push supported!' : '❌ Web push not supported');
        setIsSupported(supported);
        
        if (supported) {
          setPermission(Notification.permission);
          console.log('Current permission:', Notification.permission);
          // Always register service worker on web to ensure it's ready
          await registerServiceWorker();
        } else {
          console.warn('⚠️ Push notifications unavailable:', {
            reason: !window.isSecureContext ? 'Not secure context (HTTPS required)' :
                    !hasServiceWorker ? 'Service Workers not supported' :
                    !hasPushManager ? 'PushManager not supported' :
                    !hasNotification ? 'Notifications not supported' :
                    'Unknown reason'
          });
        }
      } catch (error) {
        console.error('❌ Error initializing push notifications:', error);
        // On error, try to detect web support as fallback
        const webSupported = 'serviceWorker' in navigator && 
                           'PushManager' in window && 
                           'Notification' in window &&
                           window.isSecureContext;
        console.log('Fallback web push check:', webSupported);
        setIsSupported(webSupported);
        if (webSupported) {
          setPermission(Notification.permission);
        }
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

  // Auto-subscribe if permission already granted
  useEffect(() => {
    const ensureSubscribed = async () => {
      if (isSupported !== true) return;
      if (permission !== 'granted') return;
      
      if (isNative) {
        // Handle native push notifications
        await setupNativePush();
      } else {
        // Handle web push notifications
        try {
          const registration = await navigator.serviceWorker.ready;
          const existing = await registration.pushManager.getSubscription();
          if (!existing) {
            await subscribeToPush();
          } else {
            // Ensure it's saved in DB for the current user
            if (user) {
              try {
                await supabase.functions.invoke('save-push-subscription', {
                  body: {
                    userId: user.id,
                    subscription: existing.toJSON(),
                    endpoint: existing.endpoint,
                  },
                });
              } catch (err) {
                console.error('Failed to save existing subscription via function:', err);
              }
            }
            setSubscription(existing);
          }
        } catch (e) {
          console.error('Auto-subscribe check failed:', e);
        }
      }
    };
    ensureSubscribed();
  }, [isSupported, permission, user, isNative]);

  const registerServiceWorker = async () => {
    if (!('serviceWorker' in navigator)) {
      console.log('Service workers are not supported');
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registered:', registration);
      return registration;
    } catch (error) {
      console.error('Service Worker registration failed:', error);
      return null;
    }
  };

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
        // Show local notification if app is in foreground
        toast.info(notification.title || 'New notification', {
          description: notification.body,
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
    if (isSupported !== true) {
      toast.error('Push notifications are not supported on this device');
      return false;
    }

    try {
      if (isNative) {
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
      } else {
        // Request web permissions
        const result = await Notification.requestPermission();
        setPermission(result);

        if (result === 'granted') {
          toast.success('Notifications enabled successfully!');
          await subscribeToPush();
          return true;
        } else {
          toast.error('Notification permission denied');
          return false;
        }
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      toast.error('Failed to request notification permission');
      return false;
    }
  };

  const subscribeToPush = async () => {
    try {
      // Always register SW first to avoid waiting on navigator.serviceWorker.ready forever
      let registration = await navigator.serviceWorker.getRegistration();
      if (!registration) {
        registration = await registerServiceWorker();
      }

      if (!registration) {
        throw new Error('Service Worker registration failed');
      }

      // Ensure an active controller exists
      try {
        await navigator.serviceWorker.ready;
      } catch {}

      // Get existing subscription or create new one
      let sub = await registration.pushManager.getSubscription();

      if (!sub) {
        const response = await supabase.functions.invoke('get-vapid-key');
        if (!response.data?.publicKey) throw new Error('Missing VAPID public key');

        sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(response.data.publicKey),
        });
      }

      setSubscription(sub);

      // Save subscription to database (server-side to handle ownership changes)
      if (user) {
        const { error } = await supabase.functions.invoke('save-push-subscription', {
          body: {
            userId: user.id,
            subscription: sub.toJSON(),
            endpoint: sub.endpoint,
          },
        });
        if (error) throw error;
      }

      return sub;
    } catch (error) {
      console.error('Error subscribing to push:', error);
      toast.error('Failed to enable push notifications');
      return null;
    }
  };

  const unsubscribe = async () => {
    if (isNative) {
      // Unregister from native push notifications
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
    } else {
      // Unsubscribe from web push
      if (!subscription) return;

      try {
        await subscription.unsubscribe();
        
        if (user) {
          await supabase
            .from('push_subscriptions')
            .delete()
            .eq('user_id', user.id);
        }

        setSubscription(null);
        toast.success('Push notifications disabled');
      } catch (error) {
        console.error('Error unsubscribing:', error);
        toast.error('Failed to disable push notifications');
      }
    }
  };

  return {
    permission,
    subscription,
    isSupported,
    isNative,
    requestPermission,
    unsubscribe,
    subscribeToPush
  };
};

// Helper function to convert VAPID key
function urlBase64ToUint8Array(base64String: string) {
  const padding = '='.repeat((4 - base64String.length % 4) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, '+')
    .replace(/_/g, '/');

  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}
