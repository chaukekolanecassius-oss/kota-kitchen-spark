import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RedeemCodeRequest {
  reward_code_id: string;
  vendor_id: string;
  device_fingerprint?: string;
}

const handler = async (req: Request): Promise<Response> => {
  console.log("redeem-reward-code function called");
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the authorization header
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Verify the user's JWT
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid authentication" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { reward_code_id, vendor_id, device_fingerprint }: RedeemCodeRequest = await req.json();

    if (!reward_code_id || !vendor_id) {
      return new Response(
        JSON.stringify({ error: "reward_code_id and vendor_id are required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if user is vendor staff for this vendor
    const { data: vendorRole } = await supabase
      .from("vendor_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("vendor_id", vendor_id)
      .maybeSingle();

    // Also check if user is admin
    const { data: adminRole } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!vendorRole && !adminRole) {
      return new Response(
        JSON.stringify({ error: "You are not authorized to redeem codes for this store" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get the reward code with reward info
    const { data: codeData, error: codeError } = await supabase
      .from("reward_codes")
      .select(`
        id,
        status,
        rewards (
          id,
          reward_type,
          reward_value,
          description,
          customer_email,
          vendor_id,
          expires_at
        )
      `)
      .eq("id", reward_code_id)
      .single();

    if (codeError || !codeData) {
      return new Response(
        JSON.stringify({ error: "Invalid reward code" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const reward = codeData.rewards as any;

    // Verify the code is for this vendor
    if (reward.vendor_id !== vendor_id) {
      return new Response(
        JSON.stringify({ error: "This code cannot be redeemed at your store" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if code is still active
    if (codeData.status !== "active") {
      return new Response(
        JSON.stringify({ error: `This code has already been ${codeData.status}` }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if expired
    if (new Date(reward.expires_at) <= new Date()) {
      // Update status to expired
      await supabase
        .from("reward_codes")
        .update({ status: "expired", expired_at: new Date().toISOString() })
        .eq("id", reward_code_id);

      return new Response(
        JSON.stringify({ error: "This code has expired" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get client IP (for audit)
    const clientIP = req.headers.get("x-forwarded-for")?.split(",")[0] || 
                     req.headers.get("x-real-ip") || 
                     "unknown";

    // Start transaction-like operations
    // 1. Update the code status to 'used'
    const { error: updateError } = await supabase
      .from("reward_codes")
      .update({ 
        status: "used", 
        used_at: new Date().toISOString() 
      })
      .eq("id", reward_code_id)
      .eq("status", "active"); // Ensure it's still active (race condition protection)

    if (updateError) {
      console.error("Error updating code status:", updateError);
      return new Response(
        JSON.stringify({ error: "Failed to redeem code. It may have already been used." }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 2. Create redemption record
    const { error: redemptionError } = await supabase
      .from("reward_redemptions")
      .insert({
        reward_code_id: reward_code_id,
        redeemed_by: user.id,
        vendor_id: vendor_id,
        device_fingerprint: device_fingerprint || null,
        ip_address: clientIP,
      });

    if (redemptionError) {
      console.error("Error creating redemption record:", redemptionError);
      // Still continue as the code was marked as used
    }

    // 3. Send push notification to store owner (optional)
    try {
      // Get vendor info for notification
      const { data: vendorData } = await supabase
        .from("vendors")
        .select("business_name, owner_id")
        .eq("id", vendor_id)
        .single();

      if (vendorData?.owner_id) {
        // Could trigger a notification here
        console.log("Redemption completed at:", vendorData.business_name);
      }
    } catch (notifyError) {
      console.error("Failed to send notification:", notifyError);
    }

    const rewardTypeLabel = {
      percentage_discount: `${reward.reward_value}% Discount`,
      fixed_discount: `R${reward.reward_value} Off`,
      free_item: reward.reward_value,
    }[reward.reward_type as string];

    console.log("Code redeemed successfully:", reward_code_id);

    return new Response(
      JSON.stringify({
        success: true,
        message: "Reward redeemed successfully!",
        reward_type: reward.reward_type,
        reward_type_label: rewardTypeLabel,
        reward_value: reward.reward_value,
        description: reward.description,
        redeemed_at: new Date().toISOString(),
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in redeem-reward-code:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to redeem code" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
