import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { customerName, orderTotal } = await req.json();

    console.log('Notifying admins of cancelled order from:', customerName);

    // Get all admin users
    const { data: adminRoles, error: adminError } = await supabaseClient
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin');

    if (adminError) {
      console.error('Error fetching admin users:', adminError);
      throw adminError;
    }

    if (!adminRoles || adminRoles.length === 0) {
      console.log('No admin users found');
      return new Response(
        JSON.stringify({ message: 'No admin users found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    console.log(`Found ${adminRoles.length} admin(s)`);

    // Get VAPID keys
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY');
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY');

    if (!vapidPublicKey || !vapidPrivateKey) {
      throw new Error('VAPID keys not configured');
    }

    // Use web-push library
    const webPush = await import('npm:web-push@3.6.7');
    
    webPush.setVapidDetails(
      'mailto:support@kotakings.com',
      vapidPublicKey,
      vapidPrivateKey
    );

    const notificationTitle = '⚠️ Order Cancelled';
    const notificationBody = `${customerName} cancelled their order of R${orderTotal}`;

    // Send notification to each admin
    const notificationResults = await Promise.allSettled(
      adminRoles.map(async (adminRole) => {
        try {
          // Get admin's push subscriptions
          const { data: subscriptions, error: subError } = await supabaseClient
            .from('push_subscriptions')
            .select('*')
            .eq('user_id', adminRole.user_id);

          if (subError) {
            console.error('Error fetching subscriptions for admin:', adminRole.user_id, subError);
            return { success: false, error: subError.message };
          }

          if (!subscriptions || subscriptions.length === 0) {
            console.log('No subscriptions for admin:', adminRole.user_id);
            return { success: false, error: 'No subscriptions' };
          }

          console.log(`Sending notification to admin ${adminRole.user_id} (${subscriptions.length} subscription(s))`);

          const payload = JSON.stringify({
            title: notificationTitle,
            body: notificationBody,
            url: '/orders',
            tag: 'order-cancelled',
          });

          // Send to all subscriptions for this admin
          const results = await Promise.allSettled(
            subscriptions.map(async (sub) => {
              try {
                console.log('Sending to subscription:', sub.endpoint.substring(0, 50) + '...');
                
                const subscription = {
                  endpoint: sub.endpoint,
                  keys: { p256dh: sub.p256dh, auth: sub.auth },
                } as any;

                if (!subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
                  console.warn('Invalid subscription for admin, deleting:', sub.id);
                  await supabaseClient.from('push_subscriptions').delete().eq('id', sub.id);
                  return { success: false, error: 'invalid subscription' };
                }
                
                await webPush.sendNotification(subscription, payload);
                
                console.log('Notification sent successfully');
                return { success: true };
              } catch (error: any) {
                console.error(`Failed to send notification:`, error.message);
                
                // If subscription is invalid (410 Gone), delete it
                if (error.statusCode === 410 || error.statusCode === 404) {
                  console.log('Subscription expired/invalid, deleting:', sub.id);
                  await supabaseClient
                    .from('push_subscriptions')
                    .delete()
                    .eq('id', sub.id);
                }
                
                return { success: false, error: error.message };
              }
            })
          );

          const successful = results.filter(r => r.status === 'fulfilled' && (r.value as any).success).length;
          return { success: successful > 0, count: successful };
        } catch (error: any) {
          console.error('Error notifying admin:', adminRole.user_id, error);
          return { success: false, error: error.message };
        }
      })
    );

    const successfulAdmins = notificationResults.filter(
      r => r.status === 'fulfilled' && (r.value as any).success
    ).length;

    console.log(`Notified ${successfulAdmins} out of ${adminRoles.length} admin(s)`);

    return new Response(
      JSON.stringify({ 
        message: `Notified ${successfulAdmins} admin(s)`,
        total: adminRoles.length,
        successful: successfulAdmins
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in notify-admins-order-cancelled:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
