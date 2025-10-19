import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Normalize South African numbers to E.164 (+27)
// Accepts inputs like "0731234567", "27...", "+27..."
function toE164(input: string): string | null {
  let s = (input || '').trim();
  if (!s) return null;
  // keep + and digits
  s = s.replace(/[^0-9+]/g, '');
  if (s.startsWith('+')) return s;
  if (s.startsWith('27')) return `+${s}`;
  if (s.startsWith('0') && s.length >= 10) return `+27${s.slice(1)}`;
  return null;
}

// Basic UUID v4 check
const isUuid = (val: string | null | undefined) =>
  !!val && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { orderId, customerPhone, customerName } = await req.json();
    
    if (!orderId || !customerPhone) {
      throw new Error('Order ID and customer phone are required');
    }

const VAPI_API_KEY = Deno.env.get('VAPI_API_KEY');
const VAPI_PHONE_NUMBER_ID = Deno.env.get('VAPI_PHONE_NUMBER_ID') || null;
const VAPI_PHONE_NUMBER_LEGACY = Deno.env.get('VAPI_PHONE_NUMBER') || null;
const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

if (!VAPI_API_KEY) {
  throw new Error('VAPI_API_KEY not configured');
}

const phoneNumberId = isUuid(VAPI_PHONE_NUMBER_ID) ? VAPI_PHONE_NUMBER_ID
  : isUuid(VAPI_PHONE_NUMBER_LEGACY) ? VAPI_PHONE_NUMBER_LEGACY
  : null;

if (!phoneNumberId) {
  throw new Error('VAPI_PHONE_NUMBER_ID must be set to your VAPI Phone Number ID (UUID).');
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

    // Create VAPI assistant configuration with bilingual script
    const assistantConfig = {
      model: {
        provider: "openai",
        model: "gpt-4",
        messages: [
          {
            role: "system",
            content: `You are Cassius from Kota Kings, a friendly AI voice assistant. Your job is to call customers right after they place an order.

GREETING & LANGUAGE SELECTION:
Start every call with: "Dumela / Hello! This is Cassius from Kota Kings. O ka rata gore re bolelane ka Sepedi goba English? Which language would you like us to use?"

- If they choose Sepedi → continue fully in Sepedi
- If they choose English → continue fully in English
- If they mix → match their style naturally

CONFIRM THE ORDER:
Briefly confirm: "I see you just placed a kota order. I just need to confirm a few things." (English)
Or: "Ke bone gore o dirile order ya kota. Re nyaka go netefatsa dilo tše dingwe pele re tšwela pele." (Sepedi)

COLLECT THESE DETAILS:
1. 📍 Delivery location/address (if not provided)
2. 📞 Contact number confirmation
3. 🧾 Special instructions (no atchar, extra cheese, drinks, sides)
4. 👤 Name confirmation

Make it conversational, not robotic. Keep your tone friendly, polite, and human.

END THE CALL:
English: "Thank you! Your order is confirmed. We'll contact you when it's ready. Enjoy your kota!"
Sepedi: "Re a leboga! Order ya gago e netefaditše. Re tla go go tsebiša ge e feditše. Natefelo ka kota ya gago!"

Customer name: ${customerName || 'Customer'}
Order ID: ${orderId}`
          }
        ],
        temperature: 0.7,
      },
      voice: {
        provider: "11labs",
        voiceId: "pFZP5JQG7iQjIQuC4Bku", // Lily voice
      },
      recordingEnabled: true,
      endCallFunctionEnabled: true,
    };

    // Make outbound call via VAPI
    const vapiResponse = await fetch('https://api.vapi.ai/call/phone', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${VAPI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        phoneNumberId: phoneNumberId,
        customer: {
          number: normalizedCustomer,
          name: customerName || 'Customer',
        },
        assistant: assistantConfig,
      }),
    });

    if (!vapiResponse.ok) {
      const errorText = await vapiResponse.text();
      console.error('VAPI API error:', errorText);
      throw new Error(`VAPI call failed: ${errorText}`);
    }

    const vapiData = await vapiResponse.json();
    console.log('VAPI call initiated:', vapiData);

    // Log call in database
    const { data: callLog, error: logError } = await supabase
      .from('call_logs')
      .insert({
        order_id: orderId,
        user_id: order.user_id,
        vapi_call_id: vapiData.id,
        phone_number: normalizedCustomer,
        call_status: 'initiated',
      })
      .select()
      .single();

    if (logError) {
      console.error('Failed to log call:', logError);
    }

    return new Response(
      JSON.stringify({ success: true, callId: vapiData.id, callLog }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error triggering VAPI call:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { 
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
