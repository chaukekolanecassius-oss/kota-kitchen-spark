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
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const segments: string[] = [];
  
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
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <title>Your Kota Kings VIP Reward</title>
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
<body style="margin: 0; padding: 0; background-color: #0a0a0a; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; -webkit-font-smoothing: antialiased;">
  
  <!-- Wrapper Table -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #0a0a0a;">
    <tr>
      <td align="center" style="padding: 40px 16px;">
        
        <!-- Main Container -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 580px; width: 100%;">
          
          <!-- Logo Header -->
          <tr>
            <td align="center" style="padding-bottom: 32px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="background: linear-gradient(135deg, #F97316, #DC2626); padding: 14px 28px; border-radius: 40px;">
                    <span style="font-size: 22px; font-weight: 800; color: #ffffff; letter-spacing: 1px; text-decoration: none;">🔥 KOTA KINGS SA</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Main Card -->
          <tr>
            <td>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #111111; border-radius: 20px; overflow: hidden; border: 1px solid #222222;">
                
                <!-- Hero Section -->
                <tr>
                  <td style="background: linear-gradient(135deg, #F97316 0%, #EA580C 50%, #DC2626 100%); padding: 48px 32px; text-align: center;">
                    <div style="font-size: 56px; margin-bottom: 16px;">👑</div>
                    <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase;">
                      VIP REWARD
                    </h1>
                    <p style="margin: 12px 0 0 0; color: rgba(255,255,255,0.9); font-size: 15px; font-weight: 400;">
                      You've been selected for an exclusive reward!
                    </p>
                  </td>
                </tr>
                
                <!-- Content Section -->
                <tr>
                  <td style="padding: 40px 32px;">
                    
                    <!-- Reward Box -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #1a1a1a; border: 2px solid #F97316; border-radius: 16px; margin-bottom: 32px;">
                      <tr>
                        <td style="padding: 32px; text-align: center;">
                          <div style="font-size: 11px; color: #F97316; font-weight: 700; text-transform: uppercase; letter-spacing: 3px; margin-bottom: 12px;">
                            YOUR EXCLUSIVE REWARD
                          </div>
                          <div style="font-size: 32px; color: #ffffff; font-weight: 800; margin-bottom: 12px;">
                            ${rewardTypeLabel}
                          </div>
                          <div style="font-size: 14px; color: #a3a3a3; line-height: 1.5;">
                            ${description}
                          </div>
                        </td>
                      </tr>
                    </table>
                    
                    <!-- Code Section -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #000000; border-radius: 12px; margin-bottom: 32px;">
                      <tr>
                        <td style="padding: 28px; text-align: center;">
                          <div style="font-size: 10px; color: #737373; font-weight: 600; text-transform: uppercase; letter-spacing: 2px; margin-bottom: 16px;">
                            🎟️ YOUR UNIQUE REDEMPTION CODE
                          </div>
                          <div style="background-color: #0a0a0a; border: 2px dashed #F97316; border-radius: 8px; padding: 18px 16px;">
                            <span style="font-family: 'Courier New', Courier, monospace; font-size: 15px; color: #F97316; font-weight: 700; letter-spacing: 1px; word-break: break-all;">
                              ${plainCode}
                            </span>
                          </div>
                        </td>
                      </tr>
                    </table>
                    
                    <!-- Store Details -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: #1a1a1a; border-radius: 12px; margin-bottom: 32px;">
                      <tr>
                        <td style="padding: 24px;">
                          <!-- Store -->
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-bottom: 1px solid #2a2a2a;">
                            <tr>
                              <td style="padding: 12px 0 16px 0;">
                                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                  <tr>
                                    <td style="vertical-align: top; padding-right: 14px;">
                                      <span style="font-size: 24px;">📍</span>
                                    </td>
                                    <td style="vertical-align: top;">
                                      <div style="font-size: 11px; color: #737373; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Redeem At</div>
                                      <div style="font-size: 17px; color: #ffffff; font-weight: 700;">${vendorName}</div>
                                      ${vendorAddress ? `<div style="font-size: 13px; color: #a3a3a3; margin-top: 4px;">${vendorAddress}</div>` : ''}
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>
                          <!-- Expiry -->
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                            <tr>
                              <td style="padding: 16px 0 8px 0;">
                                <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                                  <tr>
                                    <td style="vertical-align: top; padding-right: 14px;">
                                      <span style="font-size: 24px;">⏰</span>
                                    </td>
                                    <td style="vertical-align: top;">
                                      <div style="font-size: 11px; color: #737373; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px;">Valid Until</div>
                                      <div style="font-size: 17px; color: #ffffff; font-weight: 700;">${expiryDate}</div>
                                    </td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                    </table>
                    
                    <!-- How to Redeem -->
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 32px;">
                      <tr>
                        <td>
                          <div style="font-size: 15px; color: #ffffff; font-weight: 700; margin-bottom: 20px;">
                            📋 How to Claim Your Reward
                          </div>
                          
                          <!-- Step 1 -->
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 14px;">
                            <tr>
                              <td style="width: 36px; vertical-align: top;">
                                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #F97316, #DC2626); border-radius: 50%; text-align: center; line-height: 32px; color: #ffffff; font-weight: 700; font-size: 13px;">1</div>
                              </td>
                              <td style="vertical-align: middle; padding-left: 12px;">
                                <span style="color: #d1d5db; font-size: 14px;">Visit <strong style="color: #ffffff;">${vendorName}</strong></span>
                              </td>
                            </tr>
                          </table>
                          
                          <!-- Step 2 -->
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 14px;">
                            <tr>
                              <td style="width: 36px; vertical-align: top;">
                                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #F97316, #DC2626); border-radius: 50%; text-align: center; line-height: 32px; color: #ffffff; font-weight: 700; font-size: 13px;">2</div>
                              </td>
                              <td style="vertical-align: middle; padding-left: 12px;">
                                <span style="color: #d1d5db; font-size: 14px;">Show this email or code to staff</span>
                              </td>
                            </tr>
                          </table>
                          
                          <!-- Step 3 -->
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin-bottom: 14px;">
                            <tr>
                              <td style="width: 36px; vertical-align: top;">
                                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #F97316, #DC2626); border-radius: 50%; text-align: center; line-height: 32px; color: #ffffff; font-weight: 700; font-size: 13px;">3</div>
                              </td>
                              <td style="vertical-align: middle; padding-left: 12px;">
                                <span style="color: #d1d5db; font-size: 14px;">Staff will verify & apply your reward</span>
                              </td>
                            </tr>
                          </table>
                          
                          <!-- Step 4 -->
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                            <tr>
                              <td style="width: 36px; vertical-align: top;">
                                <div style="width: 32px; height: 32px; background: linear-gradient(135deg, #F97316, #DC2626); border-radius: 50%; text-align: center; line-height: 32px; color: #ffffff; font-weight: 700; font-size: 13px;">4</div>
                              </td>
                              <td style="vertical-align: middle; padding-left: 12px;">
                                <span style="color: #d1d5db; font-size: 14px;">Enjoy your meal! 🎉</span>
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
                  <td style="background: linear-gradient(90deg, #7f1d1d, #991b1b); padding: 18px 32px; text-align: center; border-top: 1px solid #b91c1c;">
                    <span style="color: #fecaca; font-size: 13px; font-weight: 600;">
                      ⚠️ This code can only be used <strong>ONCE</strong> and only at <strong>${vendorName}</strong>
                    </span>
                  </td>
                </tr>
                
              </table>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="padding: 32px 16px; text-align: center;">
              <p style="margin: 0 0 8px 0; color: #525252; font-size: 12px;">
                © ${new Date().getFullYear()} Kota Kings SA. All rights reserved.
              </p>
              <p style="margin: 0; color: #404040; font-size: 11px;">
                This is an automated email from our rewards system. Please do not reply.
              </p>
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

    const normalizedCustomerEmail = (customer_email ?? "").trim().toLowerCase();

    // Validate required fields
    if (!reward_type || !reward_value || !description || !normalizedCustomerEmail || !vendor_id || !expires_at) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedCustomerEmail)) {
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
    const codePrefix = plainCode.substring(0, 15);

    // Create the reward record
    const { data: rewardData, error: rewardError } = await supabase
      .from("rewards")
      .insert({
        reward_type,
        reward_value,
        description,
        customer_email: normalizedCustomerEmail,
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
      await supabase.from("rewards").delete().eq("id", rewardData.id);
      return new Response(
        JSON.stringify({ error: "Failed to create reward code" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get reward type label
    const rewardTypeLabel = {
      percentage_discount: `${reward_value}% OFF`,
      fixed_discount: `R${reward_value} OFF`,
      free_item: reward_value,
    }[reward_type];

    // Send email to customer (queued in background to avoid slowing down the response)
    const sendEmailTask = async () => {
      if (!resendApiKey) {
        console.warn("RESEND_API_KEY not configured, skipping email");
        return;
      }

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
          from: "Kota Kings Rewards <rewards@gsv-kotahub.online>",
          to: [normalizedCustomerEmail],
          subject: `🎁 Your Exclusive Reward Code from ${vendorData.business_name}`,
          html: emailHtml,
          headers: {
            "X-Entity-Ref-ID": rewardData.id, // Unique ID to prevent Gmail threading issues
          },
        });

        console.log("Email send result:", JSON.stringify(emailResult));

        if (emailResult.error) {
          console.error("Resend API error:", emailResult.error);
        } else {
          console.log(
            "Reward email sent successfully to:",
            normalizedCustomerEmail,
            "ID:",
            emailResult.data?.id
          );
        }
      } catch (emailError) {
        console.error("Failed to send email:", emailError);
      }
    };

    // Prefer background task so the UI gets a fast response.
    // (If EdgeRuntime isn't available for some reason, fall back to awaiting.)
    // deno-lint-ignore no-explicit-any
    const er: any = (globalThis as any).EdgeRuntime;
    if (er?.waitUntil) {
      er.waitUntil(sendEmailTask());
    } else {
      await sendEmailTask();
    }

    console.log("Reward created successfully:", rewardData.id);

    return new Response(
      JSON.stringify({
        success: true,
        reward_id: rewardData.id,
        code_prefix: codePrefix,
        message: "Reward created. Email sending queued.",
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
