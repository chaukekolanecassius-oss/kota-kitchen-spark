import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface SendCodeRequest {
  email: string;
  fullName: string;
  password: string;
  selectedStore?: string;
}

const generateCode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const handler = async (req: Request): Promise<Response> => {
  console.log("send-verification-code function called");
  
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, fullName, password, selectedStore }: SendCodeRequest = await req.json();
    
    console.log("Processing verification code request for:", email);

    if (!email || !fullName || !password) {
      return new Response(
        JSON.stringify({ error: "Email, full name, and password are required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Create Supabase client
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check if user already exists
    const { data: existingUser } = await supabase.auth.admin.listUsers();
    const userExists = existingUser?.users?.some(u => u.email?.toLowerCase() === email.toLowerCase());
    
    if (userExists) {
      console.log("User already exists:", email);
      return new Response(
        JSON.stringify({ error: "An account with this email already exists. Please sign in instead." }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Generate 6-digit code
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes from now

    console.log("Generated code for:", email, "expires at:", expiresAt);

    // Delete any existing codes for this email
    await supabase
      .from("verification_codes")
      .delete()
      .eq("email", email.toLowerCase());

    // Store the code with user data (password stored as-is for later signup)
    const { error: insertError } = await supabase
      .from("verification_codes")
      .insert({
        email: email.toLowerCase(),
        code,
        full_name: fullName,
        password_hash: password, // Will be hashed by Supabase Auth on actual signup
        selected_store: selectedStore || null,
        expires_at: expiresAt.toISOString(),
      });

    if (insertError) {
      console.error("Error storing verification code:", insertError);
      return new Response(
        JSON.stringify({ error: "Failed to generate verification code" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Send email with Resend
    const emailResponse = await resend.emails.send({
      from: "Kota Kings SA <noreply@gsv-kotahub.online>",
      to: [email],
      subject: "Your Kota Kings SA verification code",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
        </head>
        <body style="font-family: Arial, sans-serif; background-color: #f9f5f0; margin: 0; padding: 20px;">
          <div style="max-width: 500px; margin: 0 auto; background: linear-gradient(135deg, #e85d04, #f7b32b); border-radius: 20px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.15);">
            <div style="padding: 40px 30px; text-align: center;">
              <h1 style="color: white; margin: 0 0 10px 0; font-size: 28px; text-shadow: 0 2px 4px rgba(0,0,0,0.2);">Kota Kings SA</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 0; font-size: 14px;">Street Food Excellence</p>
            </div>
            <div style="background: white; padding: 40px 30px; text-align: center;">
              <h2 style="color: #333; margin: 0 0 20px 0; font-size: 22px;">Hi ${fullName}! 👋</h2>
              <p style="color: #666; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
                Welcome to Kota Kings SA! Use the verification code below to complete your registration:
              </p>
              <div style="background: linear-gradient(135deg, #e85d04, #f7b32b); border-radius: 15px; padding: 25px; margin: 0 0 30px 0;">
                <span style="font-size: 36px; font-weight: bold; color: white; letter-spacing: 8px; text-shadow: 0 2px 4px rgba(0,0,0,0.2);">${code}</span>
              </div>
              <p style="color: #999; font-size: 14px; margin: 0;">
                This code expires in <strong>10 minutes</strong>.
              </p>
              <p style="color: #999; font-size: 12px; margin: 20px 0 0 0;">
                If you didn't request this code, please ignore this email.
              </p>
            </div>
            <div style="background: #2a2a2a; padding: 20px; text-align: center;">
              <p style="color: rgba(255,255,255,0.6); margin: 0; font-size: 12px;">
                © ${new Date().getFullYear()} Kota Kings SA. All rights reserved.
              </p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    console.log("Resend response:", emailResponse);

    // Check if email actually sent
    if (emailResponse.error) {
      console.error("Resend error:", emailResponse.error);
      // Delete the verification code since email failed
      await supabase
        .from("verification_codes")
        .delete()
        .eq("email", email.toLowerCase());
        
      return new Response(
        JSON.stringify({ error: "Failed to send verification email. Please verify your domain at resend.com/domains or use your Resend account email for testing." }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    console.log("Email sent successfully:", emailResponse);

    return new Response(
      JSON.stringify({ success: true, message: "Verification code sent" }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in send-verification-code:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to send verification code" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
