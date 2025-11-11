import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

    // Client bound to the caller's JWT to identify the user
    const supabaseAuthClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: req.headers.get('Authorization') || '' } },
    });

    // Service role client for privileged DB ops (bypasses RLS safely in this function)
    const supabaseService = createClient(supabaseUrl, serviceKey);

    const { subscription, endpoint, userId } = await req.json();

    if (!subscription || !endpoint) {
      return new Response(
        JSON.stringify({ error: 'Missing subscription or endpoint' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Validate the caller identity
    const { data: userData, error: userError } = await supabaseAuthClient.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized: unable to identify user' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const callerId = userData.user.id;
    if (userId && userId !== callerId) {
      return new Response(
        JSON.stringify({ error: 'User ID mismatch' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Determine if this is a native or web push subscription
    let p256dh: string;
    let auth: string;

    if (subscription.type === 'native') {
      // Native push notification (FCM token)
      // Use placeholder values since native doesn't use web push keys
      p256dh = 'native';
      auth = subscription.token || 'native';
      console.log('Saving native push subscription for user:', callerId);
    } else {
      // Web push notification
      p256dh = subscription.keys?.p256dh;
      auth = subscription.keys?.auth;

      if (!p256dh || !auth) {
        return new Response(
          JSON.stringify({ error: 'Missing subscription keys (p256dh or auth)' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        );
      }
      console.log('Saving web push subscription for user:', callerId);
    }

    // Clean up any existing records for this endpoint owned by another user
    await supabaseService
      .from('push_subscriptions')
      .delete()
      .neq('user_id', callerId)
      .eq('endpoint', endpoint);

    // Upsert the subscription for the current user
    const { error: upsertError } = await supabaseService
      .from('push_subscriptions')
      .upsert(
        {
          user_id: callerId,
          endpoint,
          p256dh,
          auth,
        },
        { onConflict: 'user_id,endpoint' }
      );

    if (upsertError) {
      console.error('save-push-subscription upsert error:', upsertError);
      return new Response(
        JSON.stringify({ error: upsertError.message }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
    }

    console.log('Push subscription saved successfully for user:', callerId);
    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('save-push-subscription error:', error);
    return new Response(
      JSON.stringify({ error: error?.message || 'Unknown error' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
