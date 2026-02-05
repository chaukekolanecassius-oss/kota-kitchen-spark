import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log('Processing load shedding schedules...');
    
    // Create Supabase client with service role for admin access
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    const now = new Date().toISOString();
    console.log('Current time:', now);

    // 1. Find schedules that should START load shedding (start_datetime <= now <= end_datetime)
    // and the vendor is NOT currently in load shedding
    const { data: activeSchedules, error: activeError } = await supabase
      .from('load_shedding_schedules')
      .select('vendor_id')
      .eq('is_active', true)
      .lte('start_datetime', now)
      .gte('end_datetime', now);

    if (activeError) {
      console.error('Error fetching active schedules:', activeError);
      throw activeError;
    }

    console.log('Active load shedding schedules:', activeSchedules?.length || 0);

    // Get unique vendor IDs that should be in load shedding
    const vendorIdsInLoadShedding = [...new Set(activeSchedules?.map(s => s.vendor_id) || [])];
    
    // 2. Set is_load_shedding = true for vendors that have active schedules
    if (vendorIdsInLoadShedding.length > 0) {
      const { error: updateOnError } = await supabase
        .from('vendors')
        .update({ is_load_shedding: true })
        .in('id', vendorIdsInLoadShedding)
        .eq('is_load_shedding', false);

      if (updateOnError) {
        console.error('Error enabling load shedding for vendors:', updateOnError);
      } else {
        console.log('Enabled load shedding for vendors:', vendorIdsInLoadShedding);
      }
    }

    // 3. Find vendors that should have load shedding DISABLED
    // (no active schedules currently covering this time)
    const { data: allVendorsInLoadShedding, error: vendorError } = await supabase
      .from('vendors')
      .select('id')
      .eq('is_load_shedding', true);

    if (vendorError) {
      console.error('Error fetching vendors in load shedding:', vendorError);
      throw vendorError;
    }

    // Find vendors that are in load shedding but shouldn't be
    const vendorsToDisable = (allVendorsInLoadShedding || [])
      .map(v => v.id)
      .filter(id => !vendorIdsInLoadShedding.includes(id));

    if (vendorsToDisable.length > 0) {
      const { error: updateOffError } = await supabase
        .from('vendors')
        .update({ is_load_shedding: false })
        .in('id', vendorsToDisable);

      if (updateOffError) {
        console.error('Error disabling load shedding for vendors:', updateOffError);
      } else {
        console.log('Disabled load shedding for vendors:', vendorsToDisable);
      }
    }

    // 4. Deactivate expired schedules (end_datetime has passed)
    const { data: expiredSchedules, error: expiredError } = await supabase
      .from('load_shedding_schedules')
      .update({ is_active: false })
      .eq('is_active', true)
      .lt('end_datetime', now)
      .select('id');

    if (expiredError) {
      console.error('Error deactivating expired schedules:', expiredError);
    } else {
      console.log('Deactivated expired schedules:', expiredSchedules?.length || 0);
    }

    return new Response(
      JSON.stringify({
        success: true,
        processed_at: now,
        vendors_in_load_shedding: vendorIdsInLoadShedding.length,
        vendors_restored: vendorsToDisable.length,
        expired_schedules_deactivated: expiredSchedules?.length || 0,
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error processing load shedding:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Internal server error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
