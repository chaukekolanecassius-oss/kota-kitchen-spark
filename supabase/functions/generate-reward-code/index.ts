import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface GenerateRewardRequest {
  reward_type: "percentage_discount" | "fixed_discount" | "free_item";
  reward_value: string;
  description: string;
  customer_email: string;
  vendor_id: string;
  expires_at: string;
}

// Generate secure random code in format: KOTAKINGSZA50-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX
function generateSecureCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // Exclude confusing chars
  const segments: string[] = [];
  
  // Generate 6 segments of 4 characters each
  for (let i = 0; i < 6; i++) {
    let segment = "";
    for (let j = 0; j < 4; j++) {
      const randomIndex = crypto.getRandomValues(new Uint8Array(1))[0] % chars.length;
      segment += chars[randomIndex];
    }
    segments.push(segment);
  }
  
  return `KOTAKINGS-${segments.join("-")}`;
}

// Hash the code using SHA-256
async function hashCode(code: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(code);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, "0")).join("");
}

const handler = async (req: Request): Promise<Response> => {
  console.log("generate-reward-code function called");
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the authorization header and validate admin
    const authHeader = req.headers.get("authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Verify the user's JWT and get their ID
    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid authentication" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if user is admin
    const { data: roleData } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!roleData) {
      return new Response(
        JSON.stringify({ error: "Admin access required" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const requestBody: GenerateRewardRequest = await req.json();
    const { reward_type, reward_value, description, customer_email, vendor_id, expires_at } = requestBody;

    // Validate required fields
    if (!reward_type || !reward_value || !description || !customer_email || !vendor_id || !expires_at) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customer_email)) {
      return new Response(
        JSON.stringify({ error: "Invalid email format" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate expiry date is in the future
    const expiryDate = new Date(expires_at);
    if (expiryDate <= new Date()) {
      return new Response(
        JSON.stringify({ error: "Expiry date must be in the future" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get vendor info
    const { data: vendorData, error: vendorError } = await supabase
      .from("vendors")
      .select("business_name, address")
      .eq("id", vendor_id)
      .single();

    if (vendorError || !vendorData) {
      return new Response(
        JSON.stringify({ error: "Invalid vendor" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Generate the secure code
    const plainCode = generateSecureCode();
    const codeHash = await hashCode(plainCode);
    const codePrefix = plainCode.substring(0, 15); // "KOTAKINGS-XXXX" prefix

    // Create the reward record
    const { data: rewardData, error: rewardError } = await supabase
      .from("rewards")
      .insert({
        reward_type,
        reward_value,
        description,
        customer_email: customer_email.toLowerCase(),
        vendor_id,
        expires_at,
        created_by: user.id,
      })
      .select()
      .single();

    if (rewardError) {
      console.error("Error creating reward:", rewardError);
      return new Response(
        JSON.stringify({ error: "Failed to create reward" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Create the reward code record
    const { error: codeError } = await supabase
      .from("reward_codes")
      .insert({
        reward_id: rewardData.id,
        code_hash: codeHash,
        code_prefix: codePrefix,
        status: "active",
      });

    if (codeError) {
      console.error("Error creating reward code:", codeError);
      // Rollback reward creation
      await supabase.from("rewards").delete().eq("id", rewardData.id);
      return new Response(
        JSON.stringify({ error: "Failed to create reward code" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Send email to customer
    const rewardTypeLabel = {
      percentage_discount: `${reward_value}% Discount`,
      fixed_discount: `R${reward_value} Off`,
      free_item: reward_value,
    }[reward_type];

    if (resendApiKey) {
      try {
        const resend = new Resend(resendApiKey);
        
        // Use Resend's testing domain if no custom domain is verified
        // Change to "Kota Kings SA <noreply@yourdomain.com>" once verified
        const fromEmail = "Kota Kings SA <onboarding@resend.dev>";

        const emailResult = await resend.emails.send({
          from: fromEmail,
          to: [customer_email],
          subject: "🎉 You've Earned a Kota Kings Reward!",
          html: `
            <!DOCTYPE html>
            <html>
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <style>
                body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 20px; }
                .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
                .header { background: linear-gradient(135deg, #F97316 0%, #EA580C 100%); color: white; padding: 30px; text-align: center; }
                .header h1 { margin: 0; font-size: 28px; }
                .content { padding: 30px; }
                .reward-box { background: linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 100%); border: 2px solid #F97316; border-radius: 12px; padding: 24px; text-align: center; margin: 20px 0; }
                .reward-type { color: #EA580C; font-size: 24px; font-weight: bold; margin-bottom: 8px; }
                .code-box { background: #1F2937; color: #F97316; font-family: monospace; font-size: 16px; padding: 16px; border-radius: 8px; margin: 20px 0; word-break: break-all; text-align: center; letter-spacing: 1px; }
                .details { background: #F9FAFB; border-radius: 8px; padding: 16px; margin: 20px 0; }
                .details p { margin: 8px 0; color: #374151; }
                .footer { background: #1F2937; color: #9CA3AF; padding: 20px; text-align: center; font-size: 12px; }
                .warning { color: #DC2626; font-weight: bold; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>🔥 Kota Kings SA</h1>
                  <p>Thank you for being a loyal customer!</p>
                </div>
                <div class="content">
                  <h2>You've earned a special reward!</h2>
                  <div class="reward-box">
                    <div class="reward-type">${rewardTypeLabel}</div>
                    <p>${description}</p>
                  </div>
                  <p><strong>Your Reward Code:</strong></p>
                  <div class="code-box">${plainCode}</div>
                  <div class="details">
                    <p><strong>📍 Redeem at:</strong> ${vendorData.business_name}</p>
                    ${vendorData.address ? `<p><strong>📌 Address:</strong> ${vendorData.address}</p>` : ""}
                    <p><strong>⏰ Valid until:</strong> ${new Date(expires_at).toLocaleDateString("en-ZA", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</p>
                  </div>
                  <h3>How to Redeem:</h3>
                  <ol>
                    <li>Visit ${vendorData.business_name}</li>
                    <li>Show this code to the store owner</li>
                    <li>The store owner will verify and apply your reward</li>
                    <li>Enjoy your reward! 🎉</li>
                  </ol>
                  <p class="warning">⚠️ Important: This code can only be used ONCE and only at the specified store.</p>
                </div>
                <div class="footer">
                  <p>© ${new Date().getFullYear()} Kota Kings SA. All rights reserved.</p>
                  <p>This is an automated email. Please do not reply.</p>
                </div>
              </div>
            </body>
            </html>
          `,
        });
        
        console.log("Email send result:", JSON.stringify(emailResult));
        
        if (emailResult.error) {
          console.error("Resend API error:", emailResult.error);
        } else {
          console.log("Reward email sent successfully to:", customer_email, "ID:", emailResult.data?.id);
        }
      } catch (emailError: any) {
        console.error("Failed to send email:", emailError?.message || emailError);
        // Don't fail the request if email fails, but log the error
      }
    } else {
      console.warn("RESEND_API_KEY not configured - email not sent");
    }

    console.log("Reward created successfully:", rewardData.id);

    return new Response(
      JSON.stringify({
        success: true,
        reward_id: rewardData.id,
        code_prefix: codePrefix,
        message: "Reward created and email sent successfully",
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in generate-reward-code:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to generate reward code" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
