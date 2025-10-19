import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import "https://deno.land/x/xhr@0.1.0/mod.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { orderId, customerName } = await req.json();
    const OPENAI_API_KEY = Deno.env.get('OPENAI_API_KEY');
    
    if (!OPENAI_API_KEY) {
      throw new Error('OPENAI_API_KEY is not set');
    }

    // Request an ephemeral token from OpenAI
    const response = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-realtime-preview-2024-12-17",
        voice: "alloy",
        instructions: `You are Cassius from Kota Kings, a friendly AI voice assistant. Your job is to confirm order details right after the customer places an order.

GREETING & LANGUAGE SELECTION:
Start with: "Dumela / Hello! This is Cassius from Kota Kings. O ka rata gore re bolelane ka Sepedi goba English? Which language would you like?"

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
      }),
    });

    const data = await response.json();
    console.log("Session created:", data);

    return new Response(JSON.stringify(data), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error("Error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
