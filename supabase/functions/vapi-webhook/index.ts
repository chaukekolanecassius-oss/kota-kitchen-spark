import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.57.2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const webhookData = await req.json();
    console.log('VAPI webhook received:', JSON.stringify(webhookData, null, 2));

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    const { type, call } = webhookData;
    const callId = call?.id;

    if (!callId) {
      console.log('No call ID in webhook');
      return new Response(JSON.stringify({ received: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      });
    }

    // Find the call log entry
    const { data: callLog, error: findError } = await supabase
      .from('call_logs')
      .select('*')
      .eq('vapi_call_id', callId)
      .single();

    if (findError || !callLog) {
      console.error('Call log not found:', findError);
      return new Response(JSON.stringify({ received: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200
      });
    }

    // Handle different webhook events
    switch (type) {
      case 'call-started':
        await supabase
          .from('call_logs')
          .update({ call_status: 'in_progress' })
          .eq('id', callLog.id);
        break;

      case 'call-ended':
        const updateData: any = {
          call_status: 'completed',
          call_duration: call.duration
        };

        // Extract collected information from the call
        if (call.transcript) {
          updateData.transcript = call.transcript;
        }

        if (call.recordingUrl) {
          updateData.recording_url = call.recordingUrl;
        }

        // Parse collected data from transcript or metadata
        if (call.metadata) {
          updateData.collected_data = call.metadata;
        }

        await supabase
          .from('call_logs')
          .update(updateData)
          .eq('id', callLog.id);

        // Notify admin of call completion with collected info
        const { data: order } = await supabase
          .from('orders')
          .select('customer_name')
          .eq('id', callLog.order_id)
          .single();

        if (order) {
          await supabase.functions.invoke('send-push-notification', {
            body: {
              userId: callLog.user_id,
              title: 'Call Completed',
              body: `Your order confirmation call with Cassius is complete!`,
              data: { orderId: callLog.order_id }
            }
          });
        }
        break;

      case 'call-failed':
        await supabase
          .from('call_logs')
          .update({ 
            call_status: 'failed',
            collected_data: { error: call.error || 'Call failed' }
          })
          .eq('id', callLog.id);
        break;

      default:
        console.log('Unhandled webhook type:', type);
    }

    return new Response(
      JSON.stringify({ received: true }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('Error processing VAPI webhook:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});
