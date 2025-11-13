import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const statusLabels: Record<string, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  ready: 'Ready',
  completed: 'Completed',
  cancelled: 'Cancelled',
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

    const { orderId, customerName, newStatus, orderTotal } = await req.json();

    console.log('Notifying admins of order status change:', { orderId, customerName, newStatus });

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

    const statusLabel = statusLabels[newStatus] || newStatus;
    const notificationTitle = '📦 Order Status Updated';
    const notificationBody = `${customerName}'s order (R${orderTotal}) is now ${statusLabel}`;

    // Send notification to each admin using the unified push notification service
    const notificationResults = await Promise.allSettled(
      adminRoles.map(async (adminRole) => {
        try {
          console.log(`Sending push notification to admin: ${adminRole.user_id}`);
          
          // Call the send-push-notification edge function
          const { data, error } = await supabaseClient.functions.invoke('send-push-notification', {
            body: {
              userId: adminRole.user_id,
              title: notificationTitle,
              body: notificationBody,
              url: '/orders'
            }
          });

          if (error) {
            console.error('Error sending notification to admin:', adminRole.user_id, error);
            return { success: false, error: error.message };
          }

          console.log('Notification sent to admin:', adminRole.user_id, data);
          return { success: true, data };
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
    console.error('Error in notify-admins-order-status:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});