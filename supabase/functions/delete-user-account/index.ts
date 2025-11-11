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

    // Service role client for privileged operations
    const supabaseAdmin = createClient(supabaseUrl, serviceKey);

    // Verify the caller is authenticated
    const { data: userData, error: userError } = await supabaseAuthClient.auth.getUser();
    if (userError || !userData?.user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const userId = userData.user.id;
    console.log('Deleting account for user:', userId);

    // Delete user's related data first (cascade won't work for some relations)
    try {
      // Delete orders
      await supabaseAdmin
        .from('orders')
        .delete()
        .eq('user_id', userId);

      // Delete push subscriptions
      await supabaseAdmin
        .from('push_subscriptions')
        .delete()
        .eq('user_id', userId);

      // Delete user roles
      await supabaseAdmin
        .from('user_roles')
        .delete()
        .eq('user_id', userId);

      // Delete profile (this should cascade due to foreign key)
      await supabaseAdmin
        .from('profiles')
        .delete()
        .eq('user_id', userId);

      console.log('Deleted user data successfully');
    } catch (dataError: any) {
      console.error('Error deleting user data:', dataError);
      // Continue with user deletion even if data deletion partially fails
    }

    // Delete the auth user (this is the critical part)
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (deleteError) {
      console.error('Error deleting auth user:', deleteError);
      throw deleteError;
    }

    console.log('User account deleted successfully:', userId);

    return new Response(
      JSON.stringify({ success: true, message: 'Account deleted successfully' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 200 }
    );
  } catch (error: any) {
    console.error('Error in delete-user-account:', error);
    return new Response(
      JSON.stringify({ error: error.message || 'Failed to delete account' }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
