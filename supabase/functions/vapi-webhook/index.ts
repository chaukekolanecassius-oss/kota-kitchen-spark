import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const webhook = await req.json();
    console.log('VAPI webhook received:', JSON.stringify(webhook, null, 2));

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    const callId = webhook.call?.id;
    if (!callId) {
      console.log('No call ID in webhook');
      return new Response(JSON.stringify({ received: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Find the call log entry
    const { data: callLog } = await supabase
      .from('call_logs')
      .select('*')
      .eq('vapi_call_id', callId)
      .single();

    if (!callLog) {
      console.log('Call log not found for:', callId);
      return new Response(JSON.stringify({ received: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Handle different webhook events
    const eventType = webhook.message?.type || webhook.type;
    console.log('Event type:', eventType);

    let updateData: any = { updated_at: new Date().toISOString() };

    switch (eventType) {
      case 'call-started':
      case 'call.started':
        updateData.call_status = 'in_progress';
        break;

      case 'call-ended':
      case 'call.ended':
      case 'end-of-call-report':
        updateData.call_status = 'completed';
        updateData.call_duration = webhook.call?.duration || webhook.message?.duration;
        updateData.recording_url = webhook.call?.recordingUrl || webhook.message?.recordingUrl;
        updateData.transcript = webhook.call?.transcript || webhook.message?.transcript;
        
        // Extract collected data from transcript or messages
        if (webhook.call?.messages || webhook.message?.messages) {
          const messages = webhook.call?.messages || webhook.message?.messages || [];
          updateData.collected_data = { messages };
          
          // Detect language preference from conversation
          const conversation = messages.map((m: any) => m.content || m.message).join(' ').toLowerCase();
          if (conversation.includes('sepedi') || conversation.includes('ka sepedi')) {
            updateData.language_preference = 'sepedi';
          } else if (conversation.includes('english')) {
            updateData.language_preference = 'english';
          }
        }
        break;

      case 'call-failed':
      case 'call.failed':
        updateData.call_status = 'failed';
        break;

      case 'transcript':
      case 'message':
        // Update transcript in real-time
        const currentTranscript = callLog.transcript || '';
        const newMessage = webhook.message?.content || webhook.transcript?.text || '';
        updateData.transcript = currentTranscript + '\n' + newMessage;
        break;
    }

    // Update call log
    const { error: updateError } = await supabase
      .from('call_logs')
      .update(updateData)
      .eq('id', callLog.id);

    if (updateError) {
      console.error('Failed to update call log:', updateError);
    }

    // If call completed, notify admin
    if (updateData.call_status === 'completed') {
      console.log('Call completed, notifying admin for order:', callLog.order_id);
      
      // Get order details
      const { data: order } = await supabase
        .from('orders')
        .select('*')
        .eq('id', callLog.order_id)
        .single();

      if (order) {
        // Notify admins about completed call
        try {
          await supabase.functions.invoke('notify-admins-new-order', {
            body: {
              customerName: order.customer_name,
              orderDetails: `Call completed with recording: ${updateData.recording_url || 'No recording'}`,
              phoneNumber: order.customer_phone,
              address: order.delivery_address,
            }
          });
        } catch (notifyError) {
          console.error('Failed to notify admin:', notifyError);
        }
      }
    }

    return new Response(
      JSON.stringify({ received: true, updated: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error processing VAPI webhook:', error);
    return new Response(
      JSON.stringify({ error: error.message, received: true }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
