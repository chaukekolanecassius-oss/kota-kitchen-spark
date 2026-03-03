import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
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

    const { orderId, status } = await req.json();

    console.log('Payment status notification:', { orderId, status });

    // Get the order to find customer user_id
    const { data: order, error: orderError } = await supabaseClient
      .from('orders')
      .select('user_id, customer_name, total_amount, order_number')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error('Error fetching order:', orderError);
      throw new Error('Order not found');
    }

    if (!order.user_id) {
      console.log('No user_id on order, cannot send notification');
      return new Response(
        JSON.stringify({ message: 'No user to notify' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    let title: string;
    let body: string;

    if (status === 'verified') {
      title = '✅ Payment Approved!';
      body = `Your EFT payment of R${Number(order.total_amount).toFixed(2)} has been verified. Your order #${order.order_number || ''} is now confirmed!`;
    } else if (status === 'rejected') {
      title = '❌ Payment Rejected';
      body = `Your EFT payment for order #${order.order_number || ''} was not verified. Please contact support or place a new order.`;
    } else {
      return new Response(
        JSON.stringify({ message: 'Unknown status' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Send push notification to customer
    const { data, error } = await supabaseClient.functions.invoke('send-push-notification', {
      body: {
        userId: order.user_id,
        title,
        body,
        url: '/orders'
      }
    });

    if (error) {
      console.error('Error sending push notification:', error);
    } else {
      console.log('Push notification sent:', data);
    }

    return new Response(
      JSON.stringify({ message: 'Notification sent', data }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in notify-payment-status:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
