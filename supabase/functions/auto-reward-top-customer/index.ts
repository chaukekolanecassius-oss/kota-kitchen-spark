import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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

interface TopCustomerRewardRequest {
  user_id: string;
  user_email: string;
  vendor_id: string;
}

serve(async (req) => {
  console.log("auto-reward-top-customer function called");
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { user_id, user_email, vendor_id }: TopCustomerRewardRequest = await req.json();

    if (!user_id || !user_email || !vendor_id) {
      console.log("Missing required fields:", { user_id, user_email, vendor_id });
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log(`Processing top customer reward for user: ${user_email}`);

    // Check if user is now a top customer
    const { data: orderCountData } = await supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user_id);

    const orderCount = orderCountData?.length || 0;
    console.log(`User has ${orderCount} orders`);

    // Check if this is exactly the 7th order (first time becoming top customer)
    const { data: profileData } = await supabase
      .from('profiles')
      .select('is_top_customer, email')
      .eq('user_id', user_id)
      .single();

    // Only send reward if they just became a top customer (trigger sets this)
    if (!profileData?.is_top_customer) {
      console.log("User is not a top customer yet, skipping reward");
      return new Response(
        JSON.stringify({ success: false, reason: "Not a top customer" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Check if they already received a top customer reward
    const { data: existingReward } = await supabase
      .from('rewards')
      .select('id')
      .eq('customer_email', user_email.toLowerCase())
      .ilike('description', '%Top Customer%')
      .maybeSingle();

    if (existingReward) {
      console.log("User already received top customer reward, skipping");
      return new Response(
        JSON.stringify({ success: false, reason: "Already rewarded" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Get vendor info
    const { data: vendorData, error: vendorError } = await supabase
      .from("vendors")
      .select("business_name, address")
      .eq("id", vendor_id)
      .single();

    if (vendorError || !vendorData) {
      console.error("Invalid vendor:", vendor_id);
      return new Response(
        JSON.stringify({ error: "Invalid vendor" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Create the reward - 15% discount for top customers
    const reward_type = "percentage_discount";
    const reward_value = "15";
    const description = "🏆 Top Customer Reward - Thank you for your loyalty!";
    const expires_at = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(); // 30 days

    // Generate the secure code
    const plainCode = generateSecureCode();
    const codeHash = await hashCode(plainCode);
    const codePrefix = plainCode.substring(0, 15);

    // Get admin user ID for created_by
    const { data: adminRole } = await supabase
      .from("user_roles")
      .select("user_id")
      .eq("role", "admin")
      .limit(1)
      .single();

    const createdBy = adminRole?.user_id || user_id;

    // Create the reward record
    const { data: rewardData, error: rewardError } = await supabase
      .from("rewards")
      .insert({
        reward_type,
        reward_value,
        description,
        customer_email: user_email.toLowerCase(),
        vendor_id,
        expires_at,
        created_by: createdBy,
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

    console.log(`Top customer reward created: ${rewardData.id}`);

    // Send email to customer
    if (resendApiKey) {
      try {
        const resend = new Resend(resendApiKey);
        const fromEmail = "Kota Kings SA <noreply@gsv-kotahub.online>";

        console.log(`Sending top customer reward email to: ${user_email}`);

        const emailResult = await resend.emails.send({
          from: fromEmail,
          to: [user_email],
          subject: `🏆 Congratulations! You're Now a Top Customer at ${vendorData.business_name}!`,
          html: `
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Top Customer Reward</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f4f4f5; -webkit-font-smoothing: antialiased;">
              
              <div style="display: none; max-height: 0; overflow: hidden;">
                You've earned a 15% discount as a Top Customer at ${vendorData.business_name}! Your exclusive reward code is inside.
              </div>
              
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #f4f4f5;">
                <tr>
                  <td align="center" style="padding: 40px 20px;">
                    <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; width: 100%; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);">
                      
                      <!-- Header -->
                      <tr>
                        <td align="center" style="padding: 32px 40px 24px 40px; background-color: #ffffff;">
                          <h1 style="margin: 0; font-size: 24px; font-weight: 700; color: #18181b; letter-spacing: -0.5px;">🏆 You're a Top Customer!</h1>
                          <p style="margin: 12px 0 0 0; font-size: 16px; color: #71717a;">Thank you for your loyalty and continued support!</p>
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
                        <td style="padding: 24px 40px;">
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #fbbf24 0%, #f59e0b 100%); border-radius: 12px; overflow: hidden;">
                            <tr>
                              <td style="padding: 28px 24px; text-align: center;">
                                <p style="margin: 0 0 8px 0; font-size: 12px; text-transform: uppercase; letter-spacing: 1.5px; color: rgba(255,255,255,0.9); font-weight: 600;">Top Customer Reward</p>
                                <p style="margin: 0; font-size: 36px; font-weight: 700; color: #ffffff;">15% OFF</p>
                                <p style="margin: 12px 0 0 0; font-size: 14px; color: rgba(255,255,255,0.9);">Your Next Order</p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- Reward Code -->
                      <tr>
                        <td style="padding: 0 40px 24px 40px;">
                          <p style="margin: 0 0 12px 0; font-size: 13px; font-weight: 600; color: #71717a; text-transform: uppercase; letter-spacing: 0.5px;">Your Reward Code</p>
                          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: #18181b; border-radius: 8px;">
                            <tr>
                              <td style="padding: 16px 20px; text-align: center;">
                                <code style="font-family: 'SF Mono', SFMono-Regular, Consolas, 'Liberation Mono', Menlo, monospace; font-size: 14px; font-weight: 600; color: #fbbf24; letter-spacing: 0.5px; word-break: break-all;">${plainCode}</code>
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
                                    <td style="width: 28px; height: 28px; background-color: #f59e0b; border-radius: 50%; text-align: center; vertical-align: middle; font-size: 13px; font-weight: 600; color: #ffffff;">1</td>
                                    <td style="padding-left: 14px; font-size: 14px; color: #52525b; line-height: 1.5;">Visit <strong style="color: #18181b;">${vendorData.business_name}</strong></td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 8px 0; vertical-align: top;">
                                <table role="presentation" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="width: 28px; height: 28px; background-color: #f59e0b; border-radius: 50%; text-align: center; vertical-align: middle; font-size: 13px; font-weight: 600; color: #ffffff;">2</td>
                                    <td style="padding-left: 14px; font-size: 14px; color: #52525b; line-height: 1.5;">Show this code to the cashier</td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 8px 0; vertical-align: top;">
                                <table role="presentation" cellpadding="0" cellspacing="0">
                                  <tr>
                                    <td style="width: 28px; height: 28px; background-color: #f59e0b; border-radius: 50%; text-align: center; vertical-align: middle; font-size: 13px; font-weight: 600; color: #ffffff;">3</td>
                                    <td style="padding-left: 14px; font-size: 14px; color: #52525b; line-height: 1.5;">Enjoy 15% off your order!</td>
                                  </tr>
                                </table>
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
                                <p style="margin: 0; font-size: 13px; color: #71717a; line-height: 1.6;">
                                  Thank you for being a loyal customer!<br>
                                  This reward was automatically generated for placing 7+ orders.
                                </p>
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

        console.log("Top customer email result:", JSON.stringify(emailResult));
        
        if (emailResult.error) {
          console.error("Email send error:", emailResult.error);
        } else {
          console.log(`Top customer reward email sent to ${user_email}, ID: ${emailResult.data?.id}`);
        }
      } catch (emailError) {
        console.error("Error sending email:", emailError);
      }
    } else {
      console.log("RESEND_API_KEY not configured, skipping email");
    }

    // Send push notification to the user
    try {
      console.log("Sending push notification for top customer reward...");
      
      const pushResponse = await fetch(
        `${supabaseUrl}/functions/v1/send-push-notification`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${supabaseServiceKey}`,
          },
          body: JSON.stringify({
            userId: user_id,
            title: "🏆 You're a Top Customer!",
            body: `Congratulations! You've earned a 15% discount at ${vendorData.business_name}. Check your email for your reward code!`,
            url: "/settings",
          }),
        }
      );

      if (pushResponse.ok) {
        const pushResult = await pushResponse.json();
        console.log("Push notification result:", JSON.stringify(pushResult));
      } else {
        const pushError = await pushResponse.text();
        console.error("Push notification error:", pushError);
      }
    } catch (pushError) {
      console.error("Error sending push notification:", pushError);
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        reward_id: rewardData.id,
        message: "Top customer reward created, email and push notification sent"
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error) {
    console.error("Error in auto-reward-top-customer:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
});
