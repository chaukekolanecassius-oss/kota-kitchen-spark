import { useEffect } from 'react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export const AutoPushNotifications = () => {
  const { requestPermission, permission, isSupported, isNative } = usePushNotifications();
  const { user } = useAuth();

  useEffect(() => {
    const initPushNotifications = async () => {
      // Only auto-request for native apps
      if (!user || !isNative || isSupported !== true) {
        console.log('🔔 Push notifications: User not logged in, not native, or not supported');
        return;
      }

      console.log('🔔 Push notification status:', { permission, isNative });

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
          if (granted) {
            console.log('✅ Successfully enabled push notifications!');
            toast.success('Push notifications enabled');
          }
        } catch (error) {
          console.error('❌ Error requesting permission:', error);
        }
      }
    };

    initPushNotifications();
  }, [user, isSupported, permission, isNative, requestPermission]);

  return null; // This component doesn't render anything
};
