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
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { vendorId, customerName, customerPhone, message } = await req.json();

    if (!vendorId || !customerName || !message) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: vendorId, customerName, message' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    console.log('Notifying vendor owner of contact message:', { vendorId, customerName });

    // Get vendor owner's user_id from vendor_roles
    const { data: vendorRole, error: roleError } = await supabaseClient
      .from('vendor_roles')
      .select('user_id')
      .eq('vendor_id', vendorId)
      .eq('role', 'owner')
      .maybeSingle();

    if (roleError) {
      console.error('Error fetching vendor role:', roleError);
      throw roleError;
    }

    if (!vendorRole) {
      console.log('No owner found for vendor:', vendorId);
      return new Response(
        JSON.stringify({ message: 'No owner found for this vendor' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    const ownerId = vendorRole.user_id;
    console.log('Found vendor owner:', ownerId);

    // Get owner's profile for OneSignal player ID
    const { data: profile, error: profileError } = await supabaseClient
      .from('profiles')
      .select('onesignal_player_id, email')
      .eq('user_id', ownerId)
      .maybeSingle();

    if (profileError) {
      console.error('Error fetching owner profile:', profileError);
    }

    console.log('Owner profile:', { email: profile?.email, hasPlayerId: !!profile?.onesignal_player_id });

    // Truncate message for notification preview
    const truncatedMessage = message.length > 100 ? message.substring(0, 100) + '...' : message;
    const notificationTitle = `New Message from ${customerName}`;
    const notificationBody = `${truncatedMessage}\n\nPhone: ${customerPhone}`;

    // Send via OneSignal if player ID exists
    if (profile?.onesignal_player_id) {
      try {
        const oneSignalAppId = Deno.env.get('ONESIGNAL_APP_ID');
        const oneSignalApiKey = Deno.env.get('ONESIGNAL_REST_API_KEY');

        if (oneSignalAppId && oneSignalApiKey) {
          console.log('Sending OneSignal notification to vendor owner:', profile.onesignal_player_id);

          const oneSignalPayload = {
            app_id: oneSignalAppId,
            include_player_ids: [profile.onesignal_player_id],
            headings: { en: notificationTitle },
            contents: { en: notificationBody },
            data: { path: '/orders' },
          };

          const oneSignalResponse = await fetch('https://onesignal.com/api/v1/notifications', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Basic ${oneSignalApiKey}`,
            },
            body: JSON.stringify(oneSignalPayload),
          });

          if (oneSignalResponse.ok) {
            const result = await oneSignalResponse.json();
            console.log('OneSignal notification sent to vendor owner:', result);
            
            return new Response(
              JSON.stringify({ 
                message: 'Notification sent to vendor owner',
                provider: 'onesignal',
                successful: 1
              }),
              { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
            );
          } else {
            const error = await oneSignalResponse.text();
            console.error('OneSignal error:', error);
          }
        }
      } catch (error: any) {
        console.error('OneSignal error:', error.message);
      }
    }

    // Fallback: Call send-push-notification function
    console.log('Falling back to send-push-notification function');
    
    const { data: pushResult, error: pushError } = await supabaseClient.functions.invoke('send-push-notification', {
      body: {
        userId: ownerId,
        title: notificationTitle,
        body: notificationBody,
        url: '/orders'
      }
    });

    if (pushError) {
      console.error('Error calling send-push-notification:', pushError);
      return new Response(
        JSON.stringify({ message: 'Failed to send notification', error: pushError.message }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
      );
    }

    console.log('Notification result:', pushResult);

    return new Response(
      JSON.stringify({ 
        message: 'Notification sent to vendor owner',
        result: pushResult
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in notify-vendor-contact-message:', error);
    return new Response(
      JSON.stringify({ error: error.message }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
