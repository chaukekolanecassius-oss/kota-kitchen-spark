import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const orderId = url.searchParams.get('orderId');
    const customerName = url.searchParams.get('customerName') || 'Customer';

    // Create TwiML response for bilingual greeting
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-ZA">
    Dumela! Hello! This is Cassius from Kota Kings. 
    We're calling to confirm your order.
  </Say>
  <Gather input="speech" timeout="5" action="${url.origin}/functions/v1/twilio-voice-gather?orderId=${orderId}">
    <Say voice="alice" language="en-ZA">
      Would you like to continue in English or Sepedi? 
      Please say English or Sepedi now.
    </Say>
  </Gather>
  <Say voice="alice" language="en-ZA">
    We didn't receive your response. We'll call you back later. Goodbye!
  </Say>
</Response>`;

    return new Response(twiml, {
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'text/xml' 
      }
    });

  } catch (error) {
    console.error('Error generating TwiML:', error);
    const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-ZA">We're sorry, there was an error. Please try again later.</Say>
  <Hangup/>
</Response>`;
    
    return new Response(errorTwiml, {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' }
    });
  }
});
