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

    console.log('Notifying of order status change:', { orderId, customerName, newStatus });

    // Get the order to find the customer's user_id
    const { data: order, error: orderError } = await supabaseClient
      .from('orders')
      .select('user_id')
      .eq('id', orderId)
      .single();

    if (orderError) {
      console.error('Error fetching order:', orderError);
    }

    // Get all admin users
    const { data: adminRoles, error: adminError } = await supabaseClient
      .from('user_roles')
      .select('user_id')
      .eq('role', 'admin');

    if (adminError) {
      console.error('Error fetching admin users:', adminError);
      throw adminError;
    }

    const statusLabel = statusLabels[newStatus] || newStatus;
    
    // Customer notification
    const customerNotificationTitle = '🍔 Order Update';
    const customerNotificationBody = `Your order is now ${statusLabel}!`;
    
    // Admin notification
    const adminNotificationTitle = '📦 Order Status Updated';
    const adminNotificationBody = `${customerName}'s order (R${orderTotal}) is now ${statusLabel}`;

    // Notify the customer first
    let customerNotified = false;
    if (order?.user_id) {
      try {
        console.log(`Sending push notification to customer: ${order.user_id}`);
        
        const { data, error } = await supabaseClient.functions.invoke('send-push-notification', {
          body: {
            userId: order.user_id,
            title: customerNotificationTitle,
            body: customerNotificationBody,
            url: '/orders'
          }
        });

        if (error) {
          console.error('Error sending notification to customer:', error);
        } else {
          console.log('Notification sent to customer:', data);
          customerNotified = true;
        }
      } catch (error: any) {
        console.error('Error notifying customer:', error.message);
      }
    } else {
      console.log('No user_id found for order, cannot notify customer');
    }

    // Send notification to each admin
    let successfulAdmins = 0;
    if (adminRoles && adminRoles.length > 0) {
      console.log(`Found ${adminRoles.length} admin(s)`);
      
      const notificationResults = await Promise.allSettled(
        adminRoles.map(async (adminRole) => {
          try {
            console.log(`Sending push notification to admin: ${adminRole.user_id}`);
            
            const { data, error } = await supabaseClient.functions.invoke('send-push-notification', {
              body: {
                userId: adminRole.user_id,
                title: adminNotificationTitle,
                body: adminNotificationBody,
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

      successfulAdmins = notificationResults.filter(
        r => r.status === 'fulfilled' && (r.value as any).success
      ).length;
    }

    console.log(`Notified: customer=${customerNotified}, admins=${successfulAdmins}/${adminRoles?.length || 0}`);

    return new Response(
      JSON.stringify({ 
        message: `Notified customer=${customerNotified}, admins=${successfulAdmins}`,
        customerNotified,
        adminsNotified: successfulAdmins,
        totalAdmins: adminRoles?.length || 0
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