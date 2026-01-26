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
        
        // Using verified domain gsv-kotahub.online
        const fromEmail = "Kota Kings SA <noreply@gsv-kotahub.online>";

        const emailResult = await resend.emails.send({
          from: fromEmail,
          to: [customer_email],
          subject: "🎁 Your Exclusive Kota Kings Reward is Here!",
          html: `
            <!DOCTYPE html>
            <html lang="en">
            <head>
              <meta charset="UTF-8">
              <meta name="viewport" content="width=device-width, initial-scale=1.0">
              <title>Your Kota Kings Reward</title>
            </head>
            <body style="margin: 0; padding: 0; font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background-color: #f8f9fa;">
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td align="center" style="padding: 40px 20px;">
                    <table role="presentation" style="max-width: 600px; width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.08);">
                      
                      <!-- Header -->
                      <tr>
                        <td style="background: linear-gradient(135deg, #F97316 0%, #DC2626 100%); padding: 40px 30px; text-align: center;">
                          <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 700; letter-spacing: -0.5px;">🔥 KOTA KINGS SA</h1>
                          <p style="margin: 10px 0 0 0; color: rgba(255,255,255,0.9); font-size: 16px;">South Africa's Favourite Kota</p>
                        </td>
                      </tr>
                      
                      <!-- Main Content -->
                      <tr>
                        <td style="padding: 40px 30px;">
                          <h2 style="margin: 0 0 10px 0; color: #1f2937; font-size: 24px; font-weight: 600;">Hey there, Kota Lover! 👋</h2>
                          <p style="margin: 0 0 25px 0; color: #6b7280; font-size: 16px; line-height: 1.6;">
                            Great news! You've earned a special reward for being one of our valued customers. We appreciate you choosing Kota Kings!
                          </p>
                          
                          <!-- Reward Box -->
                          <table role="presentation" style="width: 100%; border-collapse: collapse;">
                            <tr>
                              <td style="background: linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%); border-radius: 12px; padding: 25px; text-align: center; border: 2px solid #F59E0B;">
                                <p style="margin: 0 0 8px 0; color: #92400E; font-size: 14px; text-transform: uppercase; font-weight: 600; letter-spacing: 1px;">Your Reward</p>
                                <p style="margin: 0; color: #DC2626; font-size: 28px; font-weight: 700;">${rewardTypeLabel}</p>
                                <p style="margin: 12px 0 0 0; color: #78350F; font-size: 14px;">${description}</p>
                              </td>
                            </tr>
                          </table>
                          
                          <!-- Code Box -->
                          <p style="margin: 25px 0 10px 0; color: #1f2937; font-size: 14px; font-weight: 600;">Your Unique Reward Code:</p>
                          <table role="presentation" style="width: 100%; border-collapse: collapse;">
                            <tr>
                              <td style="background-color: #1f2937; border-radius: 8px; padding: 18px; text-align: center;">
                                <code style="color: #F97316; font-size: 15px; font-weight: 600; letter-spacing: 1px; word-break: break-all;">${plainCode}</code>
                              </td>
                            </tr>
                          </table>
                          
                          <!-- Details -->
                          <table role="presentation" style="width: 100%; border-collapse: collapse; margin-top: 25px; background-color: #f9fafb; border-radius: 8px;">
                            <tr>
                              <td style="padding: 20px;">
                                <table role="presentation" style="width: 100%; border-collapse: collapse;">
                                  <tr>
                                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">📍 Redeem at:</td>
                                    <td style="padding: 8px 0; color: #1f2937; font-size: 14px; font-weight: 600; text-align: right;">${vendorData.business_name}</td>
                                  </tr>
                                  ${vendorData.address ? `
                                  <tr>
                                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">📌 Address:</td>
                                    <td style="padding: 8px 0; color: #1f2937; font-size: 14px; text-align: right;">${vendorData.address}</td>
                                  </tr>
                                  ` : ""}
                                  <tr>
                                    <td style="padding: 8px 0; color: #6b7280; font-size: 14px;">⏰ Valid until:</td>
                                    <td style="padding: 8px 0; color: #1f2937; font-size: 14px; font-weight: 600; text-align: right;">${new Date(expires_at).toLocaleDateString("en-ZA", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>
                          
                          <!-- How to Redeem -->
                          <h3 style="margin: 30px 0 15px 0; color: #1f2937; font-size: 18px; font-weight: 600;">How to Claim Your Reward:</h3>
                          <table role="presentation" style="width: 100%; border-collapse: collapse;">
                            <tr>
                              <td style="padding: 10px 0; vertical-align: top;">
                                <table role="presentation" style="border-collapse: collapse;">
                                  <tr>
                                    <td style="background-color: #F97316; color: white; width: 28px; height: 28px; border-radius: 50%; text-align: center; font-weight: 600; font-size: 14px; vertical-align: middle;">1</td>
                                    <td style="padding-left: 12px; color: #4b5563; font-size: 15px;">Visit <strong>${vendorData.business_name}</strong></td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 10px 0; vertical-align: top;">
                                <table role="presentation" style="border-collapse: collapse;">
                                  <tr>
                                    <td style="background-color: #F97316; color: white; width: 28px; height: 28px; border-radius: 50%; text-align: center; font-weight: 600; font-size: 14px; vertical-align: middle;">2</td>
                                    <td style="padding-left: 12px; color: #4b5563; font-size: 15px;">Show this code to the store owner</td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 10px 0; vertical-align: top;">
                                <table role="presentation" style="border-collapse: collapse;">
                                  <tr>
                                    <td style="background-color: #F97316; color: white; width: 28px; height: 28px; border-radius: 50%; text-align: center; font-weight: 600; font-size: 14px; vertical-align: middle;">3</td>
                                    <td style="padding-left: 12px; color: #4b5563; font-size: 15px;">They'll verify & apply your reward</td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                            <tr>
                              <td style="padding: 10px 0; vertical-align: top;">
                                <table role="presentation" style="border-collapse: collapse;">
                                  <tr>
                                    <td style="background-color: #10B981; color: white; width: 28px; height: 28px; border-radius: 50%; text-align: center; font-weight: 600; font-size: 14px; vertical-align: middle;">✓</td>
                                    <td style="padding-left: 12px; color: #4b5563; font-size: 15px;">Enjoy your reward! 🎉</td>
                                  </tr>
                                </table>
                              </td>
                            </tr>
                          </table>
                          
                          <!-- Warning -->
                          <table role="presentation" style="width: 100%; border-collapse: collapse; margin-top: 25px;">
                            <tr>
                              <td style="background-color: #FEF2F2; border-left: 4px solid #EF4444; border-radius: 0 8px 8px 0; padding: 15px;">
                                <p style="margin: 0; color: #991B1B; font-size: 13px; font-weight: 500;">
                                  ⚠️ <strong>Important:</strong> This code can only be used <strong>once</strong> and only at the specified store. Don't share it!
                                </p>
                              </td>
                            </tr>
                          </table>
                        </td>
                      </tr>
                      
                      <!-- Footer -->
                      <tr>
                        <td style="background-color: #1f2937; padding: 30px; text-align: center;">
                          <p style="margin: 0 0 10px 0; color: #F97316; font-size: 18px; font-weight: 600;">🔥 Kota Kings SA</p>
                          <p style="margin: 0; color: #9ca3af; font-size: 12px;">Thank you for being part of the Kota Kings family!</p>
                          <p style="margin: 15px 0 0 0; color: #6b7280; font-size: 11px;">© ${new Date().getFullYear()} Kota Kings SA. All rights reserved.</p>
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
