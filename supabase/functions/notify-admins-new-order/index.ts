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

    const { customerName, orderTotal, vendorId } = await req.json();

    console.log('Notifying admins and store owner of new order from:', customerName, 'vendorId:', vendorId);

    // Get all admin users
    const { data: adminRoles, error: adminError } = await supabaseClient
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin');

    if (adminError) {
      console.error('Error fetching admin users:', adminError);
      throw adminError;
    }

    // Collect all user IDs to notify (admins + vendor owner)
    const userIdsToNotify: Set<string> = new Set();

    // Add admins
    if (adminRoles) {
      adminRoles.forEach((admin) => userIdsToNotify.add(admin.user_id));
    }

    // Get vendor owner if vendorId is provided
    if (vendorId) {
      const { data: vendorOwners, error: vendorError } = await supabaseClient
        .from('vendor_roles')
        .select('user_id')
        .eq('vendor_id', vendorId)
        .eq('role', 'owner');

      if (vendorError) {
        console.error('Error fetching vendor owner:', vendorError);
      } else if (vendorOwners) {
        vendorOwners.forEach((owner) => userIdsToNotify.add(owner.user_id));
        console.log(`Found ${vendorOwners.length} vendor owner(s) for vendor ${vendorId}`);
      }
    }

    if (userIdsToNotify.size === 0) {
      console.log('No users to notify');
      return new Response(
        JSON.stringify({ message: 'No users to notify' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    console.log(`Notifying ${userIdsToNotify.size} user(s)`);

    const notificationTitle = '🔔 New Order Received!';
    const notificationBody = `${customerName} placed an order for R${orderTotal}`;

    // Send notification to each user using the unified push notification service
    const notificationResults = await Promise.allSettled(
      Array.from(userIdsToNotify).map(async (userId) => {
        try {
          console.log(`Sending push notification to user: ${userId}`);
          
          // Call the send-push-notification edge function
          const { data, error } = await supabaseClient.functions.invoke('send-push-notification', {
            body: {
              userId: userId,
              title: notificationTitle,
              body: notificationBody,
              url: '/orders'
            }
          });

          if (error) {
            console.error('Error sending notification to user:', userId, error);
            return { success: false, error: error.message };
          }

          console.log('Notification sent to user:', userId, data);
          return { success: true, data };
        } catch (error: any) {
          console.error('Error notifying user:', userId, error);
          return { success: false, error: error.message };
        }
      })
    );

    const successfulUsers = notificationResults.filter(
      r => r.status === 'fulfilled' && (r.value as any).success
    ).length;

    console.log(`Notified ${successfulUsers} out of ${userIdsToNotify.size} user(s)`);

    return new Response(
      JSON.stringify({ 
        message: `Notified ${successfulUsers} user(s)`,
        total: userIdsToNotify.size,
        successful: successfulUsers
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in notify-admins-new-order:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
