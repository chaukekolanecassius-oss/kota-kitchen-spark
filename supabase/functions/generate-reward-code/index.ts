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
  console.log("Request method:", req.method);
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    console.log("Starting reward generation process...");
    
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    
    if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
      console.error("Missing Supabase environment variables");
      return new Response(
        JSON.stringify({ error: "Server configuration error" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    
    console.log("Creating Supabase clients...");
    // 1) Auth client: validates JWT using signing keys via getClaims
    const authSupabase = createClient(
      supabaseUrl,
      supabaseAnonKey,
      { global: { headers: { Authorization: req.headers.get("authorization") ?? "" } } },
    );

    // 2) Admin client: performs inserts/reads with elevated privileges
    const adminSupabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get the authorization header and validate admin
    const authHeader = req.headers.get("authorization");
    console.log("Auth header present:", !!authHeader);
    
    if (!authHeader) {
      console.log("No authorization header provided");
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Verify the user's JWT and get their ID
    console.log("Verifying user token...");
    const parts = authHeader.trim().split(/\s+/);
    const token = parts.length >= 2 ? parts[1] : "";

    if (!token || token === "null" || token === "undefined") {
      console.log("Missing bearer token");
      return new Response(
        JSON.stringify({ error: "Authentication expired. Please sign in again." }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { data: claimsData, error: claimsError } = await authSupabase.auth.getClaims(token);

    if (claimsError || !claimsData?.claims) {
      console.error("JWT claims error:", claimsError);
      return new Response(
        JSON.stringify({ error: "Authentication expired. Please sign in again." }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const userId = claimsData.claims.sub;
    console.log("User authenticated:", userId);

    // Check if user is admin
    console.log("Checking admin role...");
    const { data: roleData, error: roleError } = await adminSupabase
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();

    if (roleError) {
      console.error("Role check error:", roleError);
    }

    if (!roleData) {
      console.log("User is not admin");
      return new Response(
        JSON.stringify({ error: "Admin access required" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    
    console.log("Admin role confirmed");

    // Parse request body
    console.log("Parsing request body...");
    let requestBody: GenerateRewardRequest;
    try {
      requestBody = await req.json();
      console.log("Request body parsed:", JSON.stringify(requestBody));
    } catch (parseError) {
      console.error("Failed to parse request body:", parseError);
      return new Response(
        JSON.stringify({ error: "Invalid request body" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }
    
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
    const { data: vendorData, error: vendorError } = await adminSupabase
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
    const { data: rewardData, error: rewardError } = await adminSupabase
      .from("rewards")
      .insert({
        reward_type,
        reward_value,
        description,
        customer_email: customer_email.toLowerCase(),
        vendor_id,
        expires_at,
        created_by: userId,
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
    const { error: codeError } = await adminSupabase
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
      await adminSupabase.from("rewards").delete().eq("id", rewardData.id);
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
        
        // Using verified domain gsv-kotahub.online
        const fromEmail = "Kota Kings SA <noreply@gsv-kotahub.online>";

        const emailResult = await resend.emails.send({
          from: fromEmail,
          to: [customer_email],
          subject: `🎁 You've Earned a Reward from ${vendorData.business_name}!`,
          html: `
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Your Reward</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f4f4f5; -webkit-font-smoothing: antialiased;">
              
              <!-- Preview Text -->
              <div style="display: none; max-height: 0; overflow: hidden;">
                You've received ${rewardTypeLabel} at ${vendorData.business_name}! Your exclusive reward code is inside.
              </div>
              
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5;">
                <tr>
                  <td align="center" style="padding: 40px 20px;">
                    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);">
                      
                      <!-- Header -->
                      <tr>
                        <td align="center" style="padding: 32px 40px 24px 40px; background-color: #ffffff;">
                          <h1 style="margin: 0; font-size: 24px; font-weight: 700; color: #18181b; letter-spacing: -0.5px;">You've Earned a Reward! 🎉</h1>
                        </td>
                      </tr>
                      
                      <!-- Divider -->
                      <tr>
                        <td style="padding: 0 40px;">
                          <div style="height: 1px; background: linear-gradient(to right, transparent, #e4e4e7, transparent);"></div>
                        </td>
                      </tr>
                      
                      <!-- Reward Card -->
                      <tr>
                        <td style="padding: 0 40px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #f97316 0%, #ea580c 100%); border-radius: 12px; overflow: hidden;">
                            <tr>
                              <td style="padding: 28px 24px; text-align: center;">
                                <p style="margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1.5px; color: rgba(255,255,255,0.8); font-weight: 600;">Your Reward</p>
                                <p style="margin: 0; font-size: 32px; font-weight: 700; color: #ffffff;">${rewardTypeLabel}</p>
                                <p style="margin: 12px 0 0 0; font-size: 14px; color: rgba(255,255,255,0.9);">${description}</p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- Reward Code -->
                      <tr>
                        <td style="padding: 24px 40px;">
                          <p style="margin: 0 0 12px 0; font-size: 13px; font-weight: 600; color: #71717a; text-transform: uppercase; letter-spacing: 0.5px;">Your Reward Code</p>
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #18181b; border-radius: 8px;">
                            <tr>
                              <td style="padding: 16px 20px; text-align: center;">
                                <code style="font-family: 'SF Mono', SFMono-Regular, Consolas, 'Liberation Mono', Menlo, monospace; font-size: 14px; font-weight: 600; color: #f97316; letter-spacing: 0.5px; word-break: break-all;">${plainCode}</code>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- Details Box -->
                      <tr>
                        <td style="padding: 0 40px 24px 40px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fafafa; border-radius: 8px; border: 1px solid #e4e4e7;">
                            <tr>
                              <td style="padding: 20px;">
                                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="padding: 6px 0;">
                                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                                        <tr>
                                          <td style="font-size: 13px; color: #71717a; width: 40%;">Redeem At</td>
                                          <td style="font-size: 13px; color: #18181b; font-weight: 600; text-align: right;">${vendorData.business_name}</td>
                                        </tr>
                                      </table>
                                    </td>
                                  </tr>
                                  ${vendorData.address ? `
                                  <tr>
                                    <td style="padding: 6px 0;">
                                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                                        <tr>
                                          <td style="font-size: 13px; color: #71717a; width: 40%;">Location</td>
                                          <td style="font-size: 13px; color: #18181b; text-align: right;">${vendorData.address}</td>
                                        </tr>
                                      </table>
                                    </td>
                                  </tr>
                                  ` : ""}
                                  <tr>
                                    <td style="padding: 6px 0;">
                                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                                        <tr>
                                          <td style="font-size: 13px; color: #71717a; width: 40%;">Valid Until</td>
                                          <td style="font-size: 13px; color: #18181b; font-weight: 600; text-align: right;">${new Date(expires_at).toLocaleDateString("en-ZA", { day: "numeric", month: "long", year: "numeric" })}</td>
                                        </tr>
                                      </table>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- How to Redeem -->
                      <tr>
                        <td style="padding: 0 40px 24px 40px;">
                          <p style="margin: 0 0 16px 0; font-size: 15px; font-weight: 600; color: #18181b;">How to Redeem</p>
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="padding: 8px 0; vertical-align: top;">
                                <table role="presentation" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="width: 28px; height: 28px; background-color: #f97316; border-radius: 50%; text-align: center; vertical-align: middle; font-size: 13px; font-weight: 600; color: #ffffff;">1</td>
                                    <td style="padding-left: 14px; font-size: 14px; color: #52525b; line-height: 1.5;">Visit <strong style="color: #18181b;">${vendorData.business_name}</strong></td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 8px 0; vertical-align: top;">
                                <table role="presentation" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="width: 28px; height: 28px; background-color: #f97316; border-radius: 50%; text-align: center; vertical-align: middle; font-size: 13px; font-weight: 600; color: #ffffff;">2</td>
                                    <td style="padding-left: 14px; font-size: 14px; color: #52525b; line-height: 1.5;">Show this code to the cashier</td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 8px 0; vertical-align: top;">
                                <table role="presentation" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="width: 28px; height: 28px; background-color: #f97316; border-radius: 50%; text-align: center; vertical-align: middle; font-size: 13px; font-weight: 600; color: #ffffff;">3</td>
                                    <td style="padding-left: 14px; font-size: 14px; color: #52525b; line-height: 1.5;">Enjoy your reward!</td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- Important Notice -->
                      <tr>
                        <td style="padding: 0 40px 32px 40px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #fef2f2; border-radius: 8px; border-left: 3px solid #ef4444;">
                            <tr>
                              <td style="padding: 14px 16px;">
                                <p style="margin: 0; font-size: 13px; color: #991b1b; line-height: 1.5;">
                                  <strong>Important:</strong> This code can only be used once at the specified store. Please don't share it with others.
                                </p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- Footer -->
                      <tr>
                        <td style="padding: 24px 40px; background-color: #fafafa; border-top: 1px solid #e4e4e7;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td align="center">
                                <p style="margin: 0; font-size: 11px; color: #a1a1aa;">© ${new Date().getFullYear()} All rights reserved.</p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                    </table>
                  </td>
                </tr>
              </table>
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

    // Send push notification to the customer if they have a profile
    // IMPORTANT: Push failures must NOT fail reward creation.
    try {
      const { data: customerProfile, error: customerProfileError } = await adminSupabase
        .from("profiles")
        .select("user_id")
        .eq("email", customer_email.toLowerCase())
        .maybeSingle();

      if (customerProfileError) {
        console.error("Error looking up customer profile for push:", customerProfileError);
      }

      if (customerProfile?.user_id) {
        console.log("Sending push notification for reward to user:", customerProfile.user_id);

        // Format expiry date for notification
        const expiryDateLabel = new Date(expires_at).toLocaleDateString("en-ZA", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });

        // Build detailed notification body
        const detailedBody =
          `🎉 ${rewardTypeLabel} at ${vendorData.business_name}!\n\n` +
          `📝 ${description}\n` +
          `📍 Location: ${vendorData.address || vendorData.business_name}\n` +
          `⏰ Valid until: ${expiryDateLabel}\n` +
          `🔑 Code: ${plainCode}\n\n` +
          `Show this code at checkout to redeem your reward!`;

        // Use the existing push function (it handles OneSignal + web/native fallbacks)
        const { data: pushData, error: pushInvokeError } = await adminSupabase.functions.invoke(
          "send-push-notification",
          {
            body: {
              userId: customerProfile.user_id,
              title: `🎁 You've Earned ${rewardTypeLabel}!`,
              body: detailedBody,
              // keep it consistent with the customer view
              url: "/orders",
            },
          },
        );

        if (pushInvokeError) {
          console.error("Push invoke error:", pushInvokeError);
        } else {
          console.log("Push notification result:", JSON.stringify(pushData));
        }
      } else {
        console.log("No profile found for customer email, skipping push notification");
      }
    } catch (pushError) {
      console.error("Error sending push notification:", pushError);
    }

    console.log("Reward created successfully:", rewardData.id);

    return new Response(
      JSON.stringify({
        success: true,
        reward_id: rewardData.id,
        code_prefix: codePrefix,
        message: "Reward created, email and push notification sent successfully",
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
