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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    const supabaseService = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Verify admin authentication
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    // Check if user is admin
    const { data: roleData } = await supabaseService
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .eq('role', 'admin')
      .maybeSingle();

    if (!roleData) {
      return new Response(
        JSON.stringify({ error: 'Forbidden: Admin access required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    const { title, body, url, userIds, sendToAll } = await req.json();

    if (!title || !body) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: title, body' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    console.log('Admin sending notification:', { title, sendToAll, userCount: userIds?.length });

    let targetUserIds = userIds || [];

    // If sendToAll is true, get all user IDs with push subscriptions
    if (sendToAll) {
      console.log('Fetching all users with push subscriptions...');
      
      // Get users with OneSignal player IDs
      const { data: oneSignalProfiles } = await supabaseService
        .from('profiles')
        .select('user_id')
        .not('onesignal_player_id', 'is', null);

      // Get users with legacy push subscriptions
      const { data: legacySubscriptions } = await supabaseService
        .from('push_subscriptions')
        .select('user_id')
        .not('user_id', 'is', null);

      // Combine and deduplicate user IDs
      const oneSignalUserIds = oneSignalProfiles?.map(p => p.user_id) || [];
      const legacyUserIds = legacySubscriptions?.map(s => s.user_id) || [];
      targetUserIds = [...new Set([...oneSignalUserIds, ...legacyUserIds])];

      console.log(`Found ${targetUserIds.length} users with push subscriptions`);
    }

    if (targetUserIds.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No users selected or found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Send notifications to each user
    const results = await Promise.allSettled(
      targetUserIds.map(async (userId) => {
        try {
          const response = await supabaseService.functions.invoke('send-push-notification', {
            body: {
              userId,
              title,
              body,
              url: url || '/orders',
            },
          });

          if (response.error) {
            console.error(`Failed to send to user ${userId}:`, response.error);
            return { userId, success: false, error: response.error };
          }

          console.log(`Notification sent to user ${userId}`);
          return { userId, success: true };
        } catch (error: any) {
          console.error(`Error sending to user ${userId}:`, error.message);
          return { userId, success: false, error: error.message };
        }
      })
    );

    const successful = results.filter(
      r => r.status === 'fulfilled' && (r.value as any).success
    ).length;
    const failed = results.length - successful;

    console.log(`Custom notification results: ${successful} successful, ${failed} failed`);

    return new Response(
      JSON.stringify({
        message: `Sent to ${successful} user(s), ${failed} failed`,
        total: targetUserIds.length,
        successful,
        failed,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in send-custom-notification:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});