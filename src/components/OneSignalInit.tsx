import { useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Capacitor } from '@capacitor/core';

declare global {
  interface Window {
    OneSignalDeferred?: Array<(OneSignal: any) => void>;
    OneSignal?: any;
    plugins?: any;
    median?: {
      onesignal?: {
        info?: () => Promise<{ oneSignalUserId?: string; pushToken?: string }>;
        onesignalInfo?: () => Promise<{ oneSignalUserId?: string; pushToken?: string }>;
      };
    };
    gonative_onesignal_info?: (data: { oneSignalUserId?: string; pushToken?: string }) => void;
  }
}

const ONESIGNAL_APP_ID = import.meta.env.VITE_ONESIGNAL_APP_ID;

export const OneSignalInit = () => {
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      console.log('[OneSignal] No user logged in, skipping initialization');
      return;
    }

    console.log('[OneSignal] Starting initialization for user:', user.id);

    // Check if running in Median.co app
    const isMedianApp = typeof window.median !== 'undefined' || 
                        typeof window.gonative_onesignal_info !== 'undefined';
    const isNative = Capacitor.isNativePlatform();
    
    console.log('[OneSignal] Platform detection:', { isMedianApp, isNative });

    if (isMedianApp) {
      // Median.co app initialization
      initMedianOneSignal();
    } else if (isNative) {
      // Native Capacitor initialization
      initNativeOneSignal();
    } else {
      // Web notifications disabled
      disableWebNotifications();
    }

    return () => {
      console.log('[OneSignal] Component unmounting');
    };
  }, [user]);

  const initMedianOneSignal = async () => {
    try {
      console.log('[OneSignal] Initializing for Median.co app...');

      // Method 1: Use median.onesignal.info() if available
      if (window.median?.onesignal?.info) {
        try {
          const info = await window.median.onesignal.info();
          console.log('[OneSignal] Median info response:', info);
          if (info?.oneSignalUserId) {
            await savePlayerIdToDatabase(info.oneSignalUserId);
            return;
          }
        } catch (e) {
          console.log('[OneSignal] median.onesignal.info() failed:', e);
        }
      }

      // Method 2: Use gonative_onesignal_info callback (legacy)
      window.gonative_onesignal_info = async (data) => {
        console.log('[OneSignal] Received OneSignal info via callback:', data);
        if (data?.oneSignalUserId) {
          await savePlayerIdToDatabase(data.oneSignalUserId);
        }
      };

      // Method 3: Try polling for the player ID (Median injects it after load)
      let attempts = 0;
      const maxAttempts = 10;
      const pollInterval = setInterval(async () => {
        attempts++;
        console.log(`[OneSignal] Polling for Median player ID (attempt ${attempts}/${maxAttempts})`);
        
        try {
          if (window.median?.onesignal?.info) {
            const info = await window.median.onesignal.info();
            if (info?.oneSignalUserId) {
              clearInterval(pollInterval);
              console.log('[OneSignal] Found player ID via polling:', info.oneSignalUserId);
              await savePlayerIdToDatabase(info.oneSignalUserId);
              return;
            }
          }
        } catch (e) {
          console.log('[OneSignal] Poll attempt failed:', e);
        }

        if (attempts >= maxAttempts) {
          clearInterval(pollInterval);
          console.warn('[OneSignal] Could not retrieve player ID from Median after max attempts');
        }
      }, 1000);

      // Clean up interval on unmount
      return () => clearInterval(pollInterval);

    } catch (error) {
      console.error('[OneSignal] Median initialization error:', error);
    }
  };

  const initNativeOneSignal = async () => {
    try {
      // Wait for OneSignal Cordova plugin to be ready
      if (!window.plugins?.OneSignal) {
        console.error('[OneSignal] Native plugin not found');
        return;
      }

      const OneSignal = window.plugins.OneSignal;
      
      console.log('[OneSignal] Initializing native OneSignal...');
      
      // Initialize with app ID
      OneSignal.setAppId(ONESIGNAL_APP_ID);
      
      // Set external user ID
      OneSignal.setExternalUserId(user?.id);
      
      // Prompt for push permission
      OneSignal.promptForPushNotificationsWithUserResponse((accepted: boolean) => {
        console.log('[OneSignal] Push permission:', accepted);
      });
      
      // Get player ID
      OneSignal.getDeviceState((deviceState: any) => {
        console.log('[OneSignal] Device state:', deviceState);
        if (deviceState.userId) {
          savePlayerIdToDatabase(deviceState.userId);
        }
      });

      // Listen for player ID changes
      OneSignal.addSubscriptionObserver((state: any) => {
        console.log('[OneSignal] Subscription changed:', state);
        if (state.to?.userId) {
          savePlayerIdToDatabase(state.to.userId);
        }
      });

    } catch (error) {
      console.error('[OneSignal] Native initialization error:', error);
    }
  };

  const disableWebNotifications = async () => {
    try {
      console.log('[OneSignal] Web notifications disabled - opting out/unsubscribing');

      // Remove any legacy web push subscription (PushManager)
      if ('serviceWorker' in navigator) {
        try {
          const registrations = await navigator.serviceWorker.getRegistrations();
          await Promise.all(
            registrations.map(async (reg) => {
              try {
                const sub = await (reg as any).pushManager?.getSubscription();
                if (sub) {
                  await sub.unsubscribe();
                }
              } catch (_) {}
            })
          );
        } catch (e) {
          console.log('[OneSignal] Failed to unsubscribe PushManager:', e);
        }
      }

      // Opt-out from OneSignal web if it was previously initialized
      try {
        const os: any = (window as any).OneSignal;
        if (os?.User?.PushSubscription?.optOut) {
          await os.User.PushSubscription.optOut();
        }
        if (os?.logout) {
          await os.logout();
        }
      } catch (e) {
        console.log('[OneSignal] OneSignal opt-out/logout skipped:', e);
      }

      // Remove saved web subscriptions from backend for this user
      if (user?.id) {
        await supabase.from('push_subscriptions').delete().eq('user_id', user.id);
      }

      // Remove OneSignal web SDK script tag if present (prevents re-init)
      document
        .querySelectorAll('script[src*="OneSignalSDK"]')
        .forEach((el) => el.parentElement?.removeChild(el));
    } catch (error) {
      console.error('[OneSignal] disableWebNotifications error:', error);
    }
  };

  const initWebOneSignal = async () => {
    // Check if OneSignal is already initialized
    if (window.OneSignal?.User) {
      console.log('[OneSignal] Already initialized, checking subscription...');
      try {
        // Try to get player ID from existing instance
        const playerId = await window.OneSignal.User.PushSubscription.id;
        console.log('[OneSignal] Existing player ID:', playerId);
        if (playerId && user?.id) {
          await savePlayerIdToDatabase(playerId);
        }
        
        // Login user if not already
        try {
          await window.OneSignal.login(user?.id);
          console.log('[OneSignal] User re-logged in:', user?.id);
        } catch (e) {
          console.log('[OneSignal] Login attempt:', e);
        }
        return;
      } catch (e) {
        console.log('[OneSignal] Error checking existing instance:', e);
      }
    }

    // Check if script already exists
    const existingScript = document.querySelector('script[src*="OneSignalSDK"]');
    if (!existingScript) {
      // Load OneSignal SDK
      const script = document.createElement('script');
      script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
      script.async = true;
      
      script.onload = () => {
        console.log('[OneSignal] SDK script loaded successfully');
      };
      
      script.onerror = (error) => {
        console.error('[OneSignal] Failed to load SDK script:', error);
      };
      
      document.head.appendChild(script);
    }

    // Initialize OneSignal
    window.OneSignalDeferred = window.OneSignalDeferred || [];
    window.OneSignalDeferred.push(async function(OneSignal) {
      try {
        console.log('[OneSignal] Initializing OneSignal for user:', user?.id);
        
        // Check if already initialized
        if (OneSignal.User) {
          console.log('[OneSignal] OneSignal already initialized');
        } else {
          await OneSignal.init({
            appId: ONESIGNAL_APP_ID,
            allowLocalhostAsSecureOrigin: true,
            notifyButton: {
              enable: false,
            },
          });
          console.log('[OneSignal] OneSignal initialized successfully');
        }

        // Set external user ID
        try {
          await OneSignal.login(user?.id);
          console.log('[OneSignal] User logged in:', user?.id);
        } catch (loginError) {
          console.log('[OneSignal] Login error (may be already logged in):', loginError);
        }

        // Check current permission state
        const permission = await OneSignal.Notifications.permission;
        console.log('[OneSignal] Current permission state:', permission);
        
        // Get player ID regardless of permission state
        let playerId = await OneSignal.User.PushSubscription.id;
        console.log('[OneSignal] Initial player ID:', playerId);

        // If no player ID and permission not denied, request permission
        if (!playerId && permission !== false) {
          console.log('[OneSignal] No player ID, requesting permission...');
          try {
            const granted = await OneSignal.Notifications.requestPermission();
            console.log('[OneSignal] Permission request result:', granted);
            
            // Wait for subscription to be created
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            // Try getting player ID again
            playerId = await OneSignal.User.PushSubscription.id;
            console.log('[OneSignal] Player ID after permission:', playerId);
          } catch (permError) {
            console.error('[OneSignal] Permission request error:', permError);
          }
        }

        if (playerId && user?.id) {
          await savePlayerIdToDatabase(playerId);
        } else {
          console.warn('[OneSignal] No player ID available. Permission:', permission);
        }

        // Listen for subscription changes
        OneSignal.User.PushSubscription.addEventListener('change', async (event: any) => {
          console.log('[OneSignal] Subscription changed:', event);
          if (event.current?.id && user?.id) {
            await savePlayerIdToDatabase(event.current.id);
          }
        });

      } catch (error) {
        console.error('[OneSignal] Initialization error:', error);
      }
    });
  };

  const savePlayerIdToDatabase = async (playerId: string) => {
    if (!user?.id) {
      console.error('[OneSignal] No user ID available');
      return;
    }
    
    try {
      console.log('[OneSignal] Saving player ID to database:', playerId);
      const { error } = await supabase
        .from('profiles')
        .update({ onesignal_player_id: playerId })
        .eq('user_id', user.id);

      if (error) {
        console.error('[OneSignal] Error saving player ID to database:', error);
      } else {
        console.log('[OneSignal] Player ID saved successfully to database');
      }
    } catch (error) {
      console.error('[OneSignal] Error saving player ID:', error);
    }
  };

  return null;
};
