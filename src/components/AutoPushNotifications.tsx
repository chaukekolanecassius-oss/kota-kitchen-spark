import { useEffect } from 'react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export const AutoPushNotifications = () => {
  const { requestPermission, subscribeToPush, permission, isSupported, subscription } = usePushNotifications();
  const { user } = useAuth();

  useEffect(() => {
    const initPushNotifications = async () => {
      if (!user || isSupported !== true) {
        console.log('🔔 Push notifications:', { 
          hasUser: !!user, 
          isSupported,
          reason: !user ? 'No user logged in' : isSupported === false ? 'Not supported' : 'Checking support...'
        });
        return;
      }

      console.log('🔔 Push notification status:', { permission, hasSubscription: !!subscription });

      // If permission denied, nothing we can do
      if (permission === 'denied') {
        console.log('❌ Notifications denied by user');
        return;
      }

      // Request permission if not yet decided
      if (permission === 'default') {
        console.log('📝 Requesting notification permission...');
        try {
          const granted = await requestPermission();
          // If permission changed to granted immediately, attempt subscribe now
          if (granted && !subscription) {
            console.log('📡 Subscribing to push notifications (post-permission)...');
            try {
              await subscribeToPush();
              console.log('✅ Successfully subscribed to push notifications!');
              toast.success('Push notifications enabled');
            } catch (error) {
              console.error('❌ Error subscribing:', error);
              toast.error('Failed to enable notifications. Please try again from Settings.');
            }
          }
        } catch (error) {
          console.error('❌ Error requesting permission:', error);
          return;
        }
      }

      // Subscribe if permission granted but not yet subscribed
      if (permission === 'granted' && !subscription) {
        console.log('📡 Subscribing to push notifications...');
        try {
          await subscribeToPush();
          console.log('✅ Successfully subscribed to push notifications!');
          toast.success('Push notifications enabled');
        } catch (error) {
          console.error('❌ Error subscribing:', error);
          toast.error('Failed to enable notifications. Please try again from Settings.');
        }
      } else if (subscription) {
        console.log('✅ Already subscribed to push notifications');
      }
    };

    initPushNotifications();
  }, [user, isSupported, permission, subscription, requestPermission, subscribeToPush]);

  return null; // This component doesn't render anything
};
