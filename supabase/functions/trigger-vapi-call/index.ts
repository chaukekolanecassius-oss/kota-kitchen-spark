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
    const { orderId, userId, customerName, customerPhone } = await req.json();
    
    console.log(`Triggering VAPI call for order ${orderId}`);

    const VAPI_API_KEY = Deno.env.get('VAPI_API_KEY');
    const VAPI_PHONE_NUMBER = Deno.env.get('VAPI_PHONE_NUMBER');
    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!VAPI_API_KEY || !VAPI_PHONE_NUMBER) {
      throw new Error('VAPI credentials not configured');
    }

    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Create the VAPI assistant configuration
    const vapiAssistant = {
      model: {
        provider: "openai",
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: `You are Cassius from Kota Kings, a friendly AI voice assistant. Your job is to call customers after they place an order.

GREETING: Start with "Dumela / Hello! This is Cassius from Kota Kings. O ka rata gore re bolelane ka Sepedi goba English? Which language would you like us to use?"

LANGUAGE HANDLING:
- If they choose Sepedi → continue fully in Sepedi
- If they choose English → continue fully in English  
- If they mix → match their style

CONFIRM ORDER: Briefly say "I see you just placed a kota order. I just need to confirm a few things."

COLLECT DETAILS: Ask for:
1. 📍 Delivery location/address
2. 📞 Contact number (confirm: ${customerPhone})
3. 🧾 Special instructions (no atchar, extra cheese, drinks, sides)
4. 👤 Confirm name: ${customerName}

Make it conversational, not robotic. Use short, simple sentences.

END CALL:
English: "Thank you! Your order is confirmed. We'll contact you when it's ready. Enjoy your kota!"
Sepedi: "Re a leboga! Order ya gago e netefaditše. Re tla go go tsebiša ge e feditše. Natefelo ka kota ya gago!"

Record all collected information for the admin.`
          }
        ]
      },
      voice: {
        provider: "11labs",
        voiceId: "pqHfZKP75CvOlQylNhV4" // Bill - warm, friendly voice
      },
      firstMessage: "Dumela! This is Cassius from Kota Kings calling about your order.",
      recordingEnabled: true,
      endCallFunctionEnabled: true
    };

    // Make the VAPI outbound call
    const vapiResponse = await fetch('https://api.vapi.ai/call/phone', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${VAPI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phoneNumberId: VAPI_PHONE_NUMBER,
        customer: {
          number: customerPhone,
          name: customerName
        },
        assistant: vapiAssistant
      })
    });

    if (!vapiResponse.ok) {
      const errorText = await vapiResponse.text();
      console.error('VAPI API error:', errorText);
      throw new Error(`VAPI call failed: ${errorText}`);
    }

    const vapiData = await vapiResponse.json();
    console.log('VAPI call initiated:', vapiData);

    // Log the call in database
    const { error: logError } = await supabase
      .from('call_logs')
      .insert({
        order_id: orderId,
        user_id: userId,
        vapi_call_id: vapiData.id,
        phone_number: customerPhone,
        call_status: 'initiated'
      });

    if (logError) {
      console.error('Error logging call:', logError);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        callId: vapiData.id,
        message: 'VAPI call initiated successfully' 
      }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200 
      }
    );

  } catch (error) {
    console.error('Error triggering VAPI call:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500 
      }
    );
  }
});
