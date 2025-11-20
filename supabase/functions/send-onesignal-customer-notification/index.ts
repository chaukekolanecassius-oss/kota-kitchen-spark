import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const statusMessages = {
  pending: {
    heading: "Order Placed",
    message: "Your order has been placed successfully."
  },
  preparing: {
    heading: "Order Update",
    message: "Your order is now being prepared."
  },
  ready: {
    heading: "Order Ready",
    message: "Your order is ready for pickup."
  },
  completed: {
    heading: "Order Delivered",
    message: "Your order has been delivered."
  },
  cancelled: {
    heading: "Order Cancelled",
    message: "Your order has been cancelled."
  }
};

interface NotificationRequest {
  playerId: string;
  status: keyof typeof statusMessages;
  customerName?: string;
  orderId?: string;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { playerId, status, customerName, orderId }: NotificationRequest = await req.json();
    
    console.log('Sending OneSignal notification:', { playerId, status, orderId });

    if (!playerId) {
      throw new Error('Player ID is required');
    }

    const appId = Deno.env.get('ONESIGNAL_APP_ID');
    const apiKey = Deno.env.get('ONESIGNAL_REST_API_KEY');

    if (!appId || !apiKey) {
      throw new Error('OneSignal credentials not configured');
    }

    const notificationData = statusMessages[status] || statusMessages.pending;

    const response = await fetch('https://api.onesignal.com/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Basic ${apiKey}`,
      },
      body: JSON.stringify({
        app_id: appId,
        include_player_ids: [playerId],
        headings: { en: notificationData.heading },
        contents: { en: notificationData.message },
        data: {
          orderId: orderId || '',
          status: status,
        },
      }),
    });

    const result = await response.json();
    
    if (!response.ok) {
      console.error('OneSignal API error:', result);
      throw new Error(`OneSignal API error: ${JSON.stringify(result)}`);
    }

    console.log('OneSignal notification sent successfully:', result);

    return new Response(
      JSON.stringify({ success: true, result }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  } catch (error: any) {
    console.error('Error in send-onesignal-customer-notification:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
