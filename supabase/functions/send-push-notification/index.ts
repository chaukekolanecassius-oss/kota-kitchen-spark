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
      return new Response(
        JSON.stringify({ message: 'No subscriptions found for user' }),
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

    // Handle native push notifications via FCM
    if (nativeSubscriptions.length > 0) {
      const fcmServerKey = Deno.env.get('FCM_SERVER_KEY');
      
      if (!fcmServerKey) {
        console.log('FCM_SERVER_KEY not configured');
        nativeResults = nativeSubscriptions.map(() => ({ 
          success: false, 
          error: 'FCM not configured' 
        }));
      } else {
        console.log(`Sending ${nativeSubscriptions.length} FCM notification(s)`);
        
        nativeResults = await Promise.allSettled(
          nativeSubscriptions.map(async (sub) => {
            try {
              // Extract token from endpoint (format: native:TOKEN)
              const token = sub.endpoint.replace('native:', '');
              
              const fcmPayload = {
                to: token,
                notification: {
                  title,
                  body,
                  sound: 'default',
                  badge: '1',
                },
                data: {
                  url: url || '/orders',
                },
                priority: 'high',
              };
              
              console.log('Sending FCM to token:', token.substring(0, 20) + '...');
              
              const response = await fetch('https://fcm.googleapis.com/fcm/send', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `key=${fcmServerKey}`,
                },
                body: JSON.stringify(fcmPayload),
              });
              
              const result = await response.json();
              
              if (!response.ok || result.failure === 1) {
                console.error('FCM error:', result);
                
                // Clean up invalid tokens
                if (result.results?.[0]?.error === 'NotRegistered' || 
                    result.results?.[0]?.error === 'InvalidRegistration') {
                  console.log('Invalid FCM token, deleting:', sub.id);
                  await supabaseClient
                    .from('push_subscriptions')
                    .delete()
                    .eq('id', sub.id);
                }
                
                return { success: false, error: result.results?.[0]?.error || 'FCM error' };
              }
              
              console.log('FCM notification sent successfully');
              return { success: true };
            } catch (error: any) {
              console.error('Failed to send FCM notification:', error.message);
              return { success: false, error: error.message };
            }
          })
        );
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
