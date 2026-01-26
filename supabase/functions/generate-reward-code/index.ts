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

// Generate secure random code in format: KOTAKINGS-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX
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

// Generate premium email HTML
function generateEmailHTML(
  plainCode: string,
  rewardTypeLabel: string,
  description: string,
  vendorName: string,
  vendorAddress: string | null,
  expiresAt: string
): string {
  const expiryDate = new Date(expiresAt).toLocaleDateString("en-ZA", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Kota Kings Reward</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
</head>
<body style="margin: 0; padding: 0; background-color: #0f0f0f; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #0f0f0f; padding: 40px 20px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%;">
          
          <!-- Header with Logo -->
          <tr>
            <td align="center" style="padding: 30px 0;">
              <table role="presentation" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="background: linear-gradient(135deg, #F97316 0%, #DC2626 100%); padding: 16px 32px; border-radius: 50px;">
                    <span style="font-size: 28px; font-weight: 800; color: #ffffff; letter-spacing: 2px;">🔥 KOTA KINGS</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Main Card -->
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(180deg, #1a1a1a 0%, #0d0d0d 100%); border-radius: 24px; border: 1px solid #262626; overflow: hidden;">
                
                <!-- Crown Banner -->
                <tr>
                  <td align="center" style="background: linear-gradient(135deg, #F97316 0%, #EA580C 50%, #DC2626 100%); padding: 40px 30px;">
                    <div style="font-size: 60px; margin-bottom: 16px;">👑</div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 800; text-transform: uppercase; letter-spacing: 2px;">
                      VIP Reward
                    </h1>
                    <p style="margin: 12px 0 0 0; color: rgba(255,255,255,0.9); font-size: 16px; font-weight: 500;">
                      Thank you for being a loyal customer!
                    </p>
                  </td>
                </tr>
                
                <!-- Reward Details -->
                <tr>
                  <td style="padding: 40px 30px;">
                    <!-- Reward Badge -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #1e1e1e 0%, #161616 100%); border: 2px solid #F97316; border-radius: 16px; margin-bottom: 30px;">
                      <tr>
                        <td align="center" style="padding: 30px;">
                          <div style="font-size: 14px; color: #F97316; font-weight: 600; text-transform: uppercase; letter-spacing: 3px; margin-bottom: 12px;">
                            YOUR REWARD
                          </div>
                          <div style="font-size: 36px; color: #ffffff; font-weight: 800; margin-bottom: 8px;">
                            ${rewardTypeLabel}
                          </div>
                          <div style="font-size: 15px; color: #9ca3af;">
                            ${description}
                          </div>
                        </td>
                      </tr>
                    </table>
                    
                    <!-- Code Box -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: #000000; border-radius: 12px; margin-bottom: 30px;">
                      <tr>
                        <td align="center" style="padding: 24px;">
                          <div style="font-size: 12px; color: #6b7280; font-weight: 600; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 12px;">
                            🎟️ YOUR UNIQUE CODE
                          </div>
                          <div style="font-family: 'Courier New', monospace; font-size: 18px; color: #F97316; font-weight: 700; letter-spacing: 2px; word-break: break-all; padding: 16px 20px; background: #0a0a0a; border-radius: 8px; border: 1px dashed #F97316;">
                            ${plainCode}
                          </div>
                        </td>
                      </tr>
                    </table>
                    
                    <!-- Store Info -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: #161616; border-radius: 12px; margin-bottom: 30px;">
                      <tr>
                        <td style="padding: 24px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="padding-bottom: 16px; border-bottom: 1px solid #262626;">
                                <div style="display: flex; align-items: center;">
                                  <span style="font-size: 20px; margin-right: 12px;">📍</span>
                                  <div>
                                    <div style="font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 1px;">Redeem At</div>
                                    <div style="font-size: 18px; color: #ffffff; font-weight: 700; margin-top: 4px;">${vendorName}</div>
                                    ${vendorAddress ? `<div style="font-size: 14px; color: #9ca3af; margin-top: 4px;">${vendorAddress}</div>` : ''}
                                  </div>
                                </div>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding-top: 16px;">
                                <div style="display: flex; align-items: center;">
                                  <span style="font-size: 20px; margin-right: 12px;">⏰</span>
                                  <div>
                                    <div style="font-size: 12px; color: #6b7280; text-transform: uppercase; letter-spacing: 1px;">Valid Until</div>
                                    <div style="font-size: 18px; color: #ffffff; font-weight: 700; margin-top: 4px;">${expiryDate}</div>
                                  </div>
                                </div>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    
                    <!-- How to Redeem -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td>
                          <div style="font-size: 16px; color: #ffffff; font-weight: 700; margin-bottom: 20px;">
                            📋 How to Redeem Your Reward
                          </div>
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                            <tr>
                              <td style="padding: 12px 0;">
                                <table role="presentation" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="width: 36px; height: 36px; background: linear-gradient(135deg, #F97316 0%, #DC2626 100%); border-radius: 50%; text-align: center; vertical-align: middle;">
                                      <span style="color: #ffffff; font-weight: 700; font-size: 14px;">1</span>
                                    </td>
                                    <td style="padding-left: 16px; color: #d1d5db; font-size: 15px;">
                                      Visit <strong style="color: #ffffff;">${vendorName}</strong>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 12px 0;">
                                <table role="presentation" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="width: 36px; height: 36px; background: linear-gradient(135deg, #F97316 0%, #DC2626 100%); border-radius: 50%; text-align: center; vertical-align: middle;">
                                      <span style="color: #ffffff; font-weight: 700; font-size: 14px;">2</span>
                                    </td>
                                    <td style="padding-left: 16px; color: #d1d5db; font-size: 15px;">
                                      Show this code to the store staff
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 12px 0;">
                                <table role="presentation" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="width: 36px; height: 36px; background: linear-gradient(135deg, #F97316 0%, #DC2626 100%); border-radius: 50%; text-align: center; vertical-align: middle;">
                                      <span style="color: #ffffff; font-weight: 700; font-size: 14px;">3</span>
                                    </td>
                                    <td style="padding-left: 16px; color: #d1d5db; font-size: 15px;">
                                      They'll verify & apply your reward
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 12px 0;">
                                <table role="presentation" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="width: 36px; height: 36px; background: linear-gradient(135deg, #F97316 0%, #DC2626 100%); border-radius: 50%; text-align: center; vertical-align: middle;">
                                      <span style="color: #ffffff; font-weight: 700; font-size: 14px;">4</span>
                                    </td>
                                    <td style="padding-left: 16px; color: #d1d5db; font-size: 15px;">
                                      Enjoy your reward! 🎉
                                    </td>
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
                
                <!-- Warning Banner -->
                <tr>
                  <td>
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(90deg, #7f1d1d 0%, #991b1b 100%); border-top: 1px solid #dc2626;">
                      <tr>
                        <td align="center" style="padding: 20px 30px;">
                          <div style="color: #fecaca; font-size: 14px; font-weight: 600;">
                            ⚠️ <strong>Important:</strong> This code can only be used <strong>ONCE</strong> and only at <strong>${vendorName}</strong>
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td align="center" style="padding: 30px;">
              <div style="color: #6b7280; font-size: 13px; line-height: 1.6;">
                <p style="margin: 0 0 8px 0;">© ${new Date().getFullYear()} Kota Kings SA. All rights reserved.</p>
                <p style="margin: 0; color: #4b5563;">This is an automated email. Please do not reply.</p>
              </div>
            </td>
          </tr>
          
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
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

    // Get reward type label
    const rewardTypeLabel = {
      percentage_discount: `${reward_value}% Discount`,
      fixed_discount: `R${reward_value} Off`,
      free_item: reward_value,
    }[reward_type];

    // Send email to customer
    if (resendApiKey) {
      try {
        const resend = new Resend(resendApiKey);
        
        const emailHtml = generateEmailHTML(
          plainCode,
          rewardTypeLabel,
          description,
          vendorData.business_name,
          vendorData.address,
          expires_at
        );

        const emailResult = await resend.emails.send({
          from: "Kota Kings SA <onboarding@resend.dev>",
          to: [customer_email],
          subject: `🎁 You've earned a VIP Reward at ${vendorData.business_name}!`,
          html: emailHtml,
        });

        console.log("Email send result:", JSON.stringify(emailResult));
        
        if (emailResult.error) {
          console.error("Resend API error:", emailResult.error);
        } else {
          console.log("Reward email sent successfully to:", customer_email, "ID:", emailResult.data?.id);
        }
      } catch (emailError) {
        console.error("Failed to send email:", emailError);
        // Don't fail the request if email fails, but log it
      }
    } else {
      console.warn("RESEND_API_KEY not configured, skipping email");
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
