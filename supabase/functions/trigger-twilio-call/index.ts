import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Normalize South African numbers to E.164 (+27)
function toE164(input: string): string | null {
  let s = (input || '').trim();
  if (!s) return null;
  s = s.replace(/[^0-9+]/g, '');
  if (s.startsWith('+')) return s;
  if (s.startsWith('27')) return `+${s}`;
  if (s.startsWith('0') && s.length >= 10) return `+27${s.slice(1)}`;
  return null;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { orderId, customerPhone, customerName } = await req.json();
    
    if (!orderId || !customerPhone) {
      throw new Error('Order ID and customer phone are required');
    }

    const TWILIO_ACCOUNT_SID = Deno.env.get('TWILIO_ACCOUNT_SID');
    const TWILIO_AUTH_TOKEN = Deno.env.get('TWILIO_AUTH_TOKEN');
    const TWILIO_PHONE_NUMBER = Deno.env.get('TWILIO_PHONE_NUMBER');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!TWILIO_ACCOUNT_SID || !TWILIO_AUTH_TOKEN || !TWILIO_PHONE_NUMBER) {
      throw new Error('Twilio credentials not configured');
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Get order details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      throw new Error('Order not found');
    }

    const normalizedCustomer = toE164(customerPhone);
    if (!normalizedCustomer) {
      throw new Error('Customer phone must be E.164 (e.g., +27XXXXXXXXX).');
    }

    const normalizedTwilioNumber = toE164(TWILIO_PHONE_NUMBER);
    if (!normalizedTwilioNumber) {
      throw new Error('TWILIO_PHONE_NUMBER must be E.164 format.');
    }

    // Create TwiML URL that will handle the conversation
    const twimlUrl = `${SUPABASE_URL}/functions/v1/twilio-voice-response?orderId=${orderId}&customerName=${encodeURIComponent(customerName || 'Customer')}`;

    // Make Twilio API call to initiate the call
    const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${TWILIO_ACCOUNT_SID}/Calls.json`;
    
    const twilioResponse = await fetch(twilioUrl, {
      method: 'POST',
      headers: {
        'Authorization': 'Basic ' + btoa(`${TWILIO_ACCOUNT_SID}:${TWILIO_AUTH_TOKEN}`),
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        To: normalizedCustomer,
        From: normalizedTwilioNumber,
        Url: twimlUrl,
        Method: 'POST',
      }),
    });

    if (!twilioResponse.ok) {
      const errorText = await twilioResponse.text();
      console.error('Twilio API error:', errorText);
      
      // Check if it's a trial account limitation error (code 21219)
      const isTrialError = errorText.includes('"code":21219') || 
                          errorText.includes('unverified') || 
                          errorText.includes('Trial accounts');
      
      // Fallback to VAPI if configured
      try {
        const vapiKey = Deno.env.get('VAPI_API_KEY');
        const vapiPhoneId = Deno.env.get('VAPI_PHONE_NUMBER_ID') || Deno.env.get('VAPI_PHONE_NUMBER');
        if (vapiKey && vapiPhoneId) {
          console.log('Attempting VAPI fallback...');
          const assistantConfig = {
            model: {
              provider: "openai",
              model: "gpt-4",
              messages: [
                {
                  role: "system",
                  content: `You are Cassius from Kota Kings, a friendly AI voice assistant. Keep it bilingual (Sepedi/English). Customer name: ${customerName || 'Customer'}. Order ID: ${orderId}`
                }
              ],
              temperature: 0.7,
            },
            voice: { provider: "11labs", voiceId: "pFZP5JQG7iQjIQuC4Bku" },
            recordingEnabled: true,
            endCallFunctionEnabled: true,
          };

          const vapiResp = await fetch('https://api.vapi.ai/call/phone', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${vapiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              phoneNumberId: vapiPhoneId,
              customer: { number: normalizedCustomer, name: customerName || 'Customer' },
              assistant: assistantConfig,
            }),
          });

          if (!vapiResp.ok) {
            const vapiErr = await vapiResp.text();
            console.error('VAPI fallback failed:', vapiErr);
            
            // If trial error, return graceful response instead of 500
            if (isTrialError) {
              return new Response(
                JSON.stringify({ 
                  success: true, 
                  warning: 'Trial account limitation - phone call skipped',
                  message: 'Order received successfully. Phone verification not available with trial account.',
                  requiresVerification: true,
                  errorDetails: 'Twilio trial accounts can only call verified numbers'
                }),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
              );
            }
            throw new Error(`Twilio failed and VAPI fallback failed: ${vapiErr}`);
          }

          const vapiData = await vapiResp.json();
          await supabase.from('call_logs').insert({
            order_id: orderId,
            user_id: order.user_id,
            vapi_call_id: vapiData.id,
            phone_number: normalizedCustomer,
            call_status: 'initiated',
          });

          return new Response(
            JSON.stringify({ success: true, fallback: 'vapi', callId: vapiData.id }),
            { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      } catch (fbErr) {
        console.error('Fallback to VAPI errored:', fbErr);
      }
      
      // If it's a trial account error and no fallback worked, return graceful response
      if (isTrialError) {
        console.log('Trial account limitation detected - allowing order to proceed without call');
        return new Response(
          JSON.stringify({ 
            success: true, 
            warning: 'Trial account limitation - phone call skipped',
            message: 'Order received successfully. To enable phone calls, verify your number in Twilio or upgrade to a paid account.',
            requiresVerification: true,
            errorDetails: errorText
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      // For other errors, throw as before
      throw new Error(`Twilio call failed: ${errorText}`);
    }

    const twilioData = await twilioResponse.json();
    console.log('Twilio call initiated:', twilioData);

    // Log call in database
    const { data: callLog, error: logError } = await supabase
      .from('call_logs')
      .insert({
        order_id: orderId,
        user_id: order.user_id,
        vapi_call_id: twilioData.sid, // Using Twilio SID instead of VAPI ID
        phone_number: normalizedCustomer,
        call_status: 'initiated',
      })
      .select()
      .single();

    if (logError) {
      console.error('Failed to log call:', logError);
    }

    return new Response(
      JSON.stringify({ success: true, callSid: twilioData.sid, callLog }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error triggering Twilio call:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
