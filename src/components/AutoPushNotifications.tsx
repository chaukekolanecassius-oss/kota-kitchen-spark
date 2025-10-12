import { useEffect } from 'react';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useAuth } from '@/hooks/useAuth';

export const AutoPushNotifications = () => {
  const { requestPermission, permission, isSupported } = usePushNotifications();
  const { user } = useAuth();

  useEffect(() => {
    const initPushNotifications = async () => {
      // Only proceed if user is logged in, notifications are supported, and not already decided
      if (!user || !isSupported || permission !== 'default') return;

      // Automatically request permission
      await requestPermission();
    };

    // Delay to avoid interrupting initial page load
    const timer = setTimeout(initPushNotifications, 2000);
    return () => clearTimeout(timer);
  }, [user, isSupported, permission]);

  return null; // This component doesn't render anything
};
