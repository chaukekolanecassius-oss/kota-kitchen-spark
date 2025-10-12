import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useAuth } from './useAuth';

export const usePushNotifications = () => {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);
  const [isSupported, setIsSupported] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    // Check if push notifications are supported
    const supported = 'serviceWorker' in navigator && 'PushManager' in window;
    setIsSupported(supported);

    if (supported) {
      setPermission(Notification.permission);
    }
  }, []);

  // Auto-subscribe if permission already granted
  useEffect(() => {
    const ensureSubscribed = async () => {
      if (!isSupported) return;
      if (permission !== 'granted') return;
      // Only subscribe if we don't already have a subscription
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
    };
    ensureSubscribed();
  }, [isSupported, permission, user]);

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

  const requestPermission = async () => {
    if (!isSupported) {
      toast.error('Push notifications are not supported on this device');
      return false;
    }

    try {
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
    } catch (error) {
      console.error('Error requesting notification permission:', error);
      toast.error('Failed to request notification permission');
      return false;
    }
  };

  const subscribeToPush = async () => {
    try {
      let registration = await navigator.serviceWorker.ready;
      
      if (!registration) {
        registration = await registerServiceWorker();
      }

      if (!registration) {
        throw new Error('Service Worker registration failed');
      }

      // Get existing subscription or create new one
      let sub = await registration.pushManager.getSubscription();

      if (!sub) {
        // You'll need to generate VAPID keys and add them to Supabase secrets
        // For now, using a placeholder - this will be replaced with actual keys
        const response = await supabase.functions.invoke('get-vapid-key');
        const { publicKey } = response.data;

        sub = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey)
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
  };

  return {
    permission,
    subscription,
    isSupported,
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
