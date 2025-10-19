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
    const specialInstructions = formData.get('SpeechResult')?.toString() || 'None';
    const callSid = formData.get('CallSid')?.toString() || '';

    console.log('Special instructions:', specialInstructions, 'for order:', orderId);

    const SUPABASE_URL = Deno.env.get('SUPABASE_URL');
    const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_ROLE_KEY!);

    // Update call logs with collected data
    await supabase
      .from('call_logs')
      .update({ 
        collected_data: { special_instructions: specialInstructions },
        call_status: 'completed'
      })
      .eq('vapi_call_id', callSid);

    // Get language preference from call log
    const { data: callLog } = await supabase
      .from('call_logs')
      .select('language_preference')
      .eq('vapi_call_id', callSid)
      .single();

    const isSepedi = callLog?.language_preference === 'sepedi';

    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-ZA">
    ${isSepedi 
      ? 'Re a leboga! Order ya gago e netefaditše. Re tla go go tsebiša ge e feditše. Natefelo ka kota ya gago!'
      : 'Thank you! Your order is confirmed. We will contact you when it is ready. Enjoy your kota!'
    }
  </Say>
  <Hangup/>
</Response>`;

    return new Response(twiml, {
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' }
    });

  } catch (error) {
    console.error('Error in final response:', error);
    const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="alice" language="en-ZA">Thank you! Your order is confirmed. Goodbye!</Say>
  <Hangup/>
</Response>`;
    
    return new Response(errorTwiml, {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'text/xml' }
    });
  }
});
