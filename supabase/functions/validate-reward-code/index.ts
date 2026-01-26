import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ValidateCodeRequest {
  code: string;
  vendor_id: string;
}

// Hash the code using SHA-256
async function hashCode(code: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(code);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

// Mask email for privacy
function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (local.length <= 2) return `${local[0]}***@${domain}`;
  return `${local.substring(0, 2)}***@${domain}`;
}

const handler = async (req: Request): Promise<Response> => {
  console.log("validate-reward-code function called");
  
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

    const { code, vendor_id }: ValidateCodeRequest = await req.json();

    if (!code || !vendor_id) {
      return new Response(
        JSON.stringify({ error: "Code and vendor_id are required" }),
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

    // Check rate limiting
    const { data: rateLimitOk } = await supabase.rpc("check_reward_rate_limit", {
      _user_id: user.id,
      _vendor_id: vendor_id,
    });

    if (!rateLimitOk) {
      return new Response(
        JSON.stringify({ error: "Too many attempts. Please wait 15 minutes before trying again." }),
        { status: 429, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // First, update any expired codes
    await supabase.rpc("update_expired_reward_codes");

    // Hash the provided code
    const codeHash = await hashCode(code.toUpperCase().trim());

    // Look up the code by hash
    const { data: codeData, error: codeError } = await supabase
      .from("reward_codes")
      .select(`
        id,
        status,
        code_prefix,
        reward_id,
        rewards (
          id,
          reward_type,
          reward_value,
          description,
          customer_email,
          vendor_id,
          expires_at,
          vendors (
            business_name
          )
        )
      `)
      .eq("code_hash", codeHash)
      .maybeSingle();

    // Record the attempt
    await supabase.from("reward_code_attempts").insert({
      user_id: user.id,
      vendor_id: vendor_id,
      was_successful: !!codeData && codeData.status === "active",
    });

    if (codeError || !codeData) {
      console.log("Invalid code attempt for hash:", codeHash.substring(0, 10) + "...");
      return new Response(
        JSON.stringify({ 
          valid: false, 
          error: "Invalid code. Please check and try again." 
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const reward = codeData.rewards as any;

    // Check if code is for this vendor
    if (reward.vendor_id !== vendor_id) {
      return new Response(
        JSON.stringify({ 
          valid: false, 
          error: `This code is not valid for your store. It can only be redeemed at ${reward.vendors?.business_name || "another store"}.` 
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check code status
    if (codeData.status === "used") {
      return new Response(
        JSON.stringify({ 
          valid: false, 
          error: "This code has already been used." 
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (codeData.status === "expired") {
      return new Response(
        JSON.stringify({ 
          valid: false, 
          error: "This code has expired." 
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if expired (double-check in case update didn't run)
    if (new Date(reward.expires_at) <= new Date()) {
      return new Response(
        JSON.stringify({ 
          valid: false, 
          error: "This code has expired." 
        }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Code is valid!
    const rewardTypeLabel = {
      percentage_discount: `${reward.reward_value}% Discount`,
      fixed_discount: `R${reward.reward_value} Off`,
      free_item: reward.reward_value,
    }[reward.reward_type as string];

    console.log("Valid code found:", codeData.id);

    return new Response(
      JSON.stringify({
        valid: true,
        reward_code_id: codeData.id,
        reward_type: reward.reward_type,
        reward_type_label: rewardTypeLabel,
        reward_value: reward.reward_value,
        description: reward.description,
        customer_email_masked: maskEmail(reward.customer_email),
        expires_at: reward.expires_at,
        store_name: reward.vendors?.business_name,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in validate-reward-code:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to validate code" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
