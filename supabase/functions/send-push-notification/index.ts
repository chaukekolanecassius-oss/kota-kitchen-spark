import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Helper function to convert base64 URL-safe to Uint8Array
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  const rawData = atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Generate OAuth2 access token for FCM v1 API
async function getAccessToken(): Promise<string> {
  const serviceAccountJson = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_JSON');
  if (!serviceAccountJson) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT_JSON not configured');
  }

  const serviceAccount = JSON.parse(serviceAccountJson);
  const now = Math.floor(Date.now() / 1000);
  
  // Create JWT
  const header = { alg: 'RS256', typ: 'JWT' };
  const payload = {
    iss: serviceAccount.client_email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  };

  const encoder = new TextEncoder();
  const headerB64 = btoa(JSON.stringify(header)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const payloadB64 = btoa(JSON.stringify(payload)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const unsignedToken = `${headerB64}.${payloadB64}`;

  // Import private key
  const pemHeader = '-----BEGIN PRIVATE KEY-----';
  const pemFooter = '-----END PRIVATE KEY-----';
  const pemContents = serviceAccount.private_key
    .replace(pemHeader, '')
    .replace(pemFooter, '')
    .replace(/\s/g, '');
  
  const binaryKey = Uint8Array.from(atob(pemContents), c => c.charCodeAt(0));
  
  const key = await crypto.subtle.importKey(
    'pkcs8',
    binaryKey,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );

  // Sign the token
  const signature = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    encoder.encode(unsignedToken)
  );

  const signatureB64 = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');

  const jwt = `${unsignedToken}.${signatureB64}`;

  // Exchange JWT for access token
  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });

  if (!tokenResponse.ok) {
    const error = await tokenResponse.text();
    throw new Error(`Failed to get access token: ${error}`);
  }

  const tokenData = await tokenResponse.json();
  return tokenData.access_token;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { userId, title, body, url } = await req.json();

    if (!userId || !title || !body) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: userId, title, body' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    console.log('Sending notification to user:', userId);

    // Get user's OneSignal player ID from profiles
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('onesignal_player_id, email')
      .eq('user_id', userId)
      .maybeSingle();

    if (profileError) {
      console.error('Error fetching profile:', profileError);
    }

    console.log('User profile:', { email: profile?.email, hasPlayerId: !!profile?.onesignal_player_id });

    // Try OneSignal notification
    let oneSignalSuccess = false;
    const oneSignalAppId = Deno.env.get('ONESIGNAL_APP_ID');
    const oneSignalApiKey = Deno.env.get('ONESIGNAL_REST_API_KEY');
    
    if (oneSignalAppId && oneSignalApiKey) {
      try {
        // First try with external_user_id (more reliable for native apps)
        console.log('Trying OneSignal notification via external_user_id:', userId);
        
        const oneSignalPayload: Record<string, any> = {
          app_id: oneSignalAppId,
          include_external_user_ids: [userId],
          headings: { en: title },
          contents: { en: body },
          // Target channel for native apps
          channel_for_external_user_ids: 'push',
          // Android: the ONLY icon shown is the small (left) one. It comes from the
          // ic_stat_kota drawable bundled in the app, tinted with the brand green.
          // large_icon is intentionally omitted so no second icon appears on the right.
          small_icon: 'ic_stat_kota',
          android_accent_color: 'FF0F9B63',
          existing_android_channel_id: 'kota_kings_urgent_v1',
          priority: 10,
          // Web push still supports a full-colour icon.
          chrome_web_icon: 'https://kota-kings.lovable.app/notification-icon.png',
          chrome_web_badge: 'https://kota-kings.lovable.app/notification-icon.png',
          firefox_icon: 'https://kota-kings.lovable.app/notification-icon.png',
        };
        
        // Only add data for deep linking in native apps
        if (url) {
          oneSignalPayload.data = { path: url };
        }

        const oneSignalResponse = await fetch('https://onesignal.com/api/v1/notifications', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Basic ${oneSignalApiKey}`,
          },
          body: JSON.stringify(oneSignalPayload),
        });

        if (oneSignalResponse.ok) {
          const result = await oneSignalResponse.json();
          console.log('OneSignal external_user_id result:', result);
          
          // Check if notification was actually sent (recipients > 0)
          if (result.id && result.recipients > 0) {
            console.log('OneSignal notification sent successfully via external_user_id');
            oneSignalSuccess = true;
            return new Response(
              JSON.stringify({ 
                message: 'OneSignal notification sent successfully',
                provider: 'onesignal',
                method: 'external_user_id',
                successful: result.recipients
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
            );
          } else {
            console.log('OneSignal external_user_id: no recipients found, trying player_id...');
          }
        } else {
          const error = await oneSignalResponse.text();
          console.error('OneSignal external_user_id error:', error);
        }

        // Fallback to player_id if external_user_id didn't work
        if (!oneSignalSuccess && profile?.onesignal_player_id) {
          console.log('Trying OneSignal notification via player_id:', profile.onesignal_player_id);
          
          const playerPayload: Record<string, any> = {
            app_id: oneSignalAppId,
            include_player_ids: [profile.onesignal_player_id],
            headings: { en: title },
            contents: { en: body },
            // Android: the ONLY icon shown is the small (left) one. It comes from the
            // ic_stat_kota drawable bundled in the app, tinted with the brand green.
            // large_icon is intentionally omitted so no second icon appears on the right.
            small_icon: 'ic_stat_kota',
            android_accent_color: 'FF0F9B63',
            existing_android_channel_id: 'kota_kings_urgent_v1',
            priority: 10,
            // Web push still supports a full-colour icon.
            chrome_web_icon: 'https://kota-kings.lovable.app/notification-icon.png',
            chrome_web_badge: 'https://kota-kings.lovable.app/notification-icon.png',
            firefox_icon: 'https://kota-kings.lovable.app/notification-icon.png',
          };
          
          if (url) {
            playerPayload.data = { path: url };
          }

          const playerResponse = await fetch('https://onesignal.com/api/v1/notifications', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Basic ${oneSignalApiKey}`,
            },
            body: JSON.stringify(playerPayload),
          });

          if (playerResponse.ok) {
            const result = await playerResponse.json();
            console.log('OneSignal player_id result:', result);
            
            // Check if the player ID is invalid
            if (result.errors?.invalid_player_ids?.includes(profile.onesignal_player_id)) {
              console.log('Invalid OneSignal player ID detected, clearing from database');
              
              // Clear the invalid player ID from the profile
              await supabaseClient
                .from('profiles')
                .update({ onesignal_player_id: null })
                .eq('user_id', userId);
              
              console.log('Cleared invalid player ID, falling back to legacy push');
            } else if (result.id && !result.errors?.length) {
              oneSignalSuccess = true;
              return new Response(
                JSON.stringify({ 
                  message: 'OneSignal notification sent successfully',
                  provider: 'onesignal',
                  method: 'player_id',
                  successful: result.recipients ?? 1
                }),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
              );
            }
          } else {
            const error = await playerResponse.text();
            console.error('OneSignal player_id error:', error);
          }
        }
      } catch (error: any) {
        console.error('OneSignal error:', error.message);
      }
    } else {
      console.log('OneSignal not configured');
    }

    // Fallback to existing push notification system if OneSignal fails or not configured
    console.log('Falling back to legacy push notification system');

    // Get user's push subscriptions
    const { data: subscriptions, error: subError } = await supabaseClient
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', userId);

    if (subError) {
      console.error('Error fetching subscriptions:', subError);
      throw subError;
    }

    if (!subscriptions || subscriptions.length === 0) {
      console.log('No subscriptions found for user:', userId);
      console.log('User needs to enable notifications in settings');
      return new Response(
        JSON.stringify({ 
          message: 'No push subscriptions found for user. User may need to enable notifications in settings.',
          userId: userId,
          hasOneSignalId: !!profile?.onesignal_player_id
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    console.log(`Found ${subscriptions.length} subscription(s)`);

    // Separate native and web subscriptions
    const nativeSubscriptions = subscriptions.filter(sub => 
      sub.endpoint && sub.endpoint.startsWith('native:')
    );
    const webSubscriptions = subscriptions.filter(sub => 
      sub.endpoint && !sub.endpoint.startsWith('native:')
    );

    console.log(`Native: ${nativeSubscriptions.length}, Web: ${webSubscriptions.length}`);

    let webResults = [];
    let nativeResults = [];

    // Handle web push notifications
    if (webSubscriptions.length > 0) {
      const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
      const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');

      if (!vapidPublicKey || !vapidPrivateKey) {
        console.error('VAPID keys not configured');
      } else {
        const webPush = await import('npm:web-push@3.6.7');
        
        webPush.setVapidDetails(
          'mailto:support@kotakings.com',
          vapidPublicKey,
          vapidPrivateKey
        );

        const payload = JSON.stringify({
          title,
          body,
          url: url || '/',
          tag: 'order-update',
          icon: 'https://kota-kings.lovable.app/notification-icon.png',
          badge: 'https://kota-kings.lovable.app/notification-icon.png',
        });

        webResults = await Promise.allSettled(
          webSubscriptions.map(async (sub) => {
            try {
              console.log('Sending web push to:', sub.endpoint.substring(0, 50) + '...');
              
              // Reconstruct Web Push subscription object from stored columns
              const subscription = {
                endpoint: sub.endpoint,
                keys: { p256dh: sub.p256dh, auth: sub.auth },
              } as any;

              if (!subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
                console.warn('Invalid web subscription, missing endpoint/keys. Cleaning up:', sub.id);
                await supabaseClient.from('push_subscriptions').delete().eq('id', sub.id);
                return { success: false, error: 'invalid subscription' };
              }

              await webPush.sendNotification(subscription, payload);
              
              console.log('Web notification sent successfully');
              return { success: true };
            } catch (error: any) {
              console.error(`Failed to send web notification:`, error.message);
              
              if (error.statusCode === 410 || error.statusCode === 404) {
                console.log('Web subscription expired/invalid, deleting:', sub.id);
                await supabaseClient
                  .from('push_subscriptions')
                  .delete()
                  .eq('id', sub.id);
              }
              
              return { success: false, error: error.message };
            }
          })
        );
      }
    }

    // Handle native push notifications via FCM v1 API
    if (nativeSubscriptions.length > 0) {
      const serviceAccountJson = Deno.env.get('FIREBASE_SERVICE_ACCOUNT_JSON');
      
      if (!serviceAccountJson) {
        console.log('FIREBASE_SERVICE_ACCOUNT_JSON not configured');
        nativeResults = nativeSubscriptions.map(() => ({ 
          success: false, 
          error: 'FCM not configured' 
        }));
      } else {
        try {
          const serviceAccount = JSON.parse(serviceAccountJson);
          const projectId = serviceAccount.project_id;
          
          // Get OAuth2 access token
          const accessToken = await getAccessToken();
          console.log(`Sending ${nativeSubscriptions.length} FCM v1 notification(s)`);
          
          nativeResults = await Promise.allSettled(
            nativeSubscriptions.map(async (sub) => {
              try {
                // Extract token from endpoint (format: native:TOKEN)
                const token = sub.endpoint.replace('native:', '');
                
                const fcmPayload = {
                  message: {
                    token: token,
                    notification: {
                      title,
                      body,
                    },
                    data: {
                      url: url || '/orders',
                    },
                    android: {
                      priority: 'high',
                      notification: {
                        sound: 'default',
                        click_action: url || '/orders',
                        // Single left-side crown icon, tinted brand green.
                        icon: 'ic_stat_kota',
                        color: '#0F9B63',
                      },
                    },
                    apns: {
                      payload: {
                        aps: {
                          sound: 'default',
                          badge: 1,
                        },
                      },
                    },
                  },
                };
                
                console.log('Sending FCM v1 to token:', token.substring(0, 20) + '...');
                
                const response = await fetch(
                  `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
                  {
                    method: 'POST',
                    headers: {
                      'Content-Type': 'application/json',
                      'Authorization': `Bearer ${accessToken}`,
                    },
                    body: JSON.stringify(fcmPayload),
                  }
                );
                
                if (!response.ok) {
                  const errorText = await response.text();
                  console.error('FCM v1 error:', errorText);
                  
                  // Clean up invalid tokens
                  if (errorText.includes('NOT_FOUND') || 
                      errorText.includes('INVALID_ARGUMENT') || 
                      errorText.includes('UNREGISTERED')) {
                    console.log('Invalid FCM token, deleting:', sub.id);
                    await supabaseClient
                      .from('push_subscriptions')
                      .delete()
                      .eq('id', sub.id);
                  }
                  
                  return { success: false, error: errorText };
                }
                
                console.log('FCM v1 notification sent successfully');
                return { success: true };
              } catch (error: any) {
                console.error('Failed to send FCM v1 notification:', error.message);
                return { success: false, error: error.message };
              }
            })
          );
        } catch (error: any) {
          console.error('Error with FCM v1 setup:', error.message);
          nativeResults = nativeSubscriptions.map(() => ({ 
            success: false, 
            error: `FCM v1 setup failed: ${error.message}` 
          }));
        }
      }
    }

    const allResults = [...webResults, ...nativeResults];
    const successful = allResults.filter(r => r.status === 'fulfilled' && (r.value as any).success).length;
    const failed = allResults.length - successful;

    console.log(`Notification results: ${successful} successful, ${failed} failed`);

    return new Response(
      JSON.stringify({ 
        message: `Sent ${successful} notification(s), ${failed} failed`,
        total: subscriptions.length,
        successful,
        failed
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in send-push-notification:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
