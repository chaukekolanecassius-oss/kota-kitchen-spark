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
    const url = new URL(req.url);
    const orderId = url.searchParams.get('orderId');
    const formData = await req.formData();
    const speechResult = formData.get('SpeechResult')?.toString().toLowerCase() || '';
    const callSid = formData.get('CallSid')?.toString() || '';

    console.log('Speech result:', speechResult, 'for order:', orderId);

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Update language preference in call logs
    const languagePreference = speechResult.includes('sepedi') ? 'sepedi' : 'english';
    
    await supabase
      .from('call_logs')
      .update({ language_preference: languagePreference })
      .eq('vapi_call_id', callSid);

    // Generate bilingual TwiML based on language choice
    let twiml = '';
    
    if (languagePreference === 'sepedi') {
      twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-ZA">
    Go lokile. Ke bone gore o dirile order ya kota. 
    Re nyaka go netefatsa dintlha tše dingwe pele re tšwela pele.
  </Say>
  <Gather input="speech" timeout="10" action="${url.origin}/functions/v1/twilio-voice-final?orderId=${orderId}">
    <Say voice="alice" language="en-ZA">
      A o ka re botša gore o nyaka dife ka mo go ikgethilego? 
      Mohlala: ga go be le atchar, goba cheese e oketšegilego?
    </Say>
  </Gather>
  <Say voice="alice" language="en-ZA">
    Re a leboga! Order ya gago e netefaditše. 
    Re tla go go tsebiša ge e feditše. Natefelo ka kota ya gago!
  </Say>
  <Hangup/>
</Response>`;
    } else {
      twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-ZA">
    Great! I see you just placed a kota order. 
    I just need to confirm a few details before we proceed.
  </Say>
  <Gather input="speech" timeout="10" action="${url.origin}/functions/v1/twilio-voice-final?orderId=${orderId}">
    <Say voice="alice" language="en-ZA">
      Do you have any special instructions? 
      For example: no atchar, extra cheese, or any drinks and sides?
    </Say>
  </Gather>
  <Say voice="alice" language="en-ZA">
    Thank you! Your order is confirmed. 
    We'll contact you when it's ready. Enjoy your kota!
  </Say>
  <Hangup/>
</Response>`;
    }

    return new Response(twiml, {
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' }
    });

  } catch (error) {
    console.error('Error processing gather:', error);
    const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-ZA">Sorry, there was an error. Your order is confirmed. Goodbye!</Say>
  <Hangup/>
</Response>`;
    
    return new Response(errorTwiml, {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' }
    });
  }
});
