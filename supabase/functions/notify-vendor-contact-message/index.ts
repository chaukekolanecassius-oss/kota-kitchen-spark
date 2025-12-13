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

    const { vendorId, customerName, customerPhone, message } = await req.json();

    if (!vendorId || !customerName || !message) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: vendorId, customerName, message' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    console.log('Notifying about contact message:', { vendorId, customerName });

    // Collect all users to notify (admins + vendor owner)
    const usersToNotify: string[] = [];

    // Get all admin users (same as order notifications)
    const { data: adminRoles, error: adminError } = await supabaseClient
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin');

    if (adminError) {
      console.error('Error fetching admin users:', adminError);
    } else if (adminRoles && adminRoles.length > 0) {
      console.log(`Found ${adminRoles.length} admin(s)`);
      adminRoles.forEach(role => {
        if (!usersToNotify.includes(role.user_id)) {
          usersToNotify.push(role.user_id);
        }
      });
    }

    // Also get vendor owner
    const { data: vendorRole, error: roleError } = await supabaseClient
      .from('vendor_roles')
      .select('user_id')
      .eq('vendor_id', vendorId)
      .eq('role', 'owner')
      .maybeSingle();

    if (roleError) {
      console.error('Error fetching vendor role:', roleError);
    } else if (vendorRole && !usersToNotify.includes(vendorRole.user_id)) {
      console.log('Found vendor owner:', vendorRole.user_id);
      usersToNotify.push(vendorRole.user_id);
    }

    if (usersToNotify.length === 0) {
      console.log('No users to notify');
      return new Response(
        JSON.stringify({ message: 'No users to notify' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    console.log(`Notifying ${usersToNotify.length} user(s)`);

    // Truncate message for notification preview
    const truncatedMessage = message.length > 80 ? message.substring(0, 80) + '...' : message;
    const notificationTitle = `📩 New Message from ${customerName}`;
    const notificationBody = `${truncatedMessage}\n📞 ${customerPhone}`;

    // Send notification to each user using the unified push notification service
    const notificationResults = await Promise.allSettled(
      usersToNotify.map(async (userId) => {
        try {
          console.log(`Sending push notification to user: ${userId}`);
          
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

    console.log(`Notified ${successfulUsers} out of ${usersToNotify.length} user(s)`);

    return new Response(
      JSON.stringify({ 
        message: `Notified ${successfulUsers} user(s)`,
        total: usersToNotify.length,
        successful: successfulUsers
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in notify-vendor-contact-message:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
