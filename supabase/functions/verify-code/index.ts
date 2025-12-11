import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface VerifyCodeRequest {
  email: string;
  code: string;
}

const handler = async (req: Request): Promise<Response> => {
  console.log("verify-code function called");
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, code }: VerifyCodeRequest = await req.json();
    
    console.log("Verifying code for:", email);

    if (!email || !code) {
      return new Response(
        JSON.stringify({ error: "Email and code are required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (!/^\d{6}$/.test(code)) {
      return new Response(
        JSON.stringify({ error: "Code must be exactly 6 digits" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Create Supabase client with service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the verification record
    const { data: verificationData, error: fetchError } = await supabase
      .from("verification_codes")
      .select("*")
      .eq("email", email.toLowerCase())
      .eq("code", code)
      .single();

    if (fetchError || !verificationData) {
      console.log("Invalid code for:", email);
      return new Response(
        JSON.stringify({ error: "Incorrect code. Please try again." }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if code is expired
    const expiresAt = new Date(verificationData.expires_at);
    if (expiresAt < new Date()) {
      console.log("Code expired for:", email);
      // Delete expired code
      await supabase
        .from("verification_codes")
        .delete()
        .eq("id", verificationData.id);
        
      return new Response(
        JSON.stringify({ error: "Code expired. Please request a new one." }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("Code verified successfully for:", email, "Creating user account...");

    // Create the user account using Supabase Auth
    const { data: authData, error: signUpError } = await supabase.auth.admin.createUser({
      email: email.toLowerCase(),
      password: verificationData.password_hash,
      email_confirm: true, // Mark email as verified since they verified with code
      user_metadata: {
        full_name: verificationData.full_name,
      },
    });

    if (signUpError) {
      console.error("Error creating user:", signUpError);
      return new Response(
        JSON.stringify({ error: signUpError.message || "Failed to create account" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("User created successfully:", authData.user?.id);

    // Update profile with selected store if provided
    if (verificationData.selected_store && authData.user) {
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ nearest_shop: verificationData.selected_store })
        .eq("user_id", authData.user.id);

      if (profileError) {
        console.error("Error updating profile:", profileError);
      } else {
        console.log("Profile updated with store:", verificationData.selected_store);
      }
    }

    // Delete the verification code
    await supabase
      .from("verification_codes")
      .delete()
      .eq("id", verificationData.id);

    console.log("Verification code deleted, returning success");

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: "Account created successfully",
        email: email.toLowerCase()
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in verify-code:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Verification failed" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
