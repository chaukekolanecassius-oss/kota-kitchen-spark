import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "npm:resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface ResumeRequest {
  email: string;
  password: string;
}

const generateCode = (): string => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const handler = async (req: Request): Promise<Response> => {
  console.log("resume-pending-signup function called");

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { email, password }: ResumeRequest = await req.json();

    if (!email || !password) {
      return new Response(
        JSON.stringify({ error: "Email and password required" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const normalizedEmail = email.trim().toLowerCase();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Confirm there is no auth user yet for this email.
    // Check profiles table first (reliable + indexed).
    const { data: existingProfile, error: profileError } = await supabase
      .from("profiles")
      .select("user_id")
      .ilike("email", normalizedEmail)
      .maybeSingle();

    if (existingProfile) {
      console.log("Profile exists for", normalizedEmail, "- not pending");
      return new Response(
        JSON.stringify({ pending: false, error: "Account already exists" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Also check auth.users by paging through all users (defensive).
    // If ANY error occurs or we find the user, fail safe and DO NOT send a verification code.
    let foundInAuth = false;
    let authCheckFailed = false;
    try {
      let page = 1;
      const perPage = 1000;
      // Cap at 10 pages (10k users) to avoid runaway loops.
      for (let i = 0; i < 10; i++) {
        const { data: usersList, error: listErr } = await supabase.auth.admin.listUsers({ page, perPage });
        if (listErr) { authCheckFailed = true; break; }
        const users = usersList?.users || [];
        if (users.some((u) => u.email?.toLowerCase() === normalizedEmail)) {
          foundInAuth = true;
          break;
        }
        if (users.length < perPage) break;
        page++;
      }
    } catch (e) {
      console.error("auth.admin.listUsers failed:", e);
      authCheckFailed = true;
    }

    if (foundInAuth || authCheckFailed || profileError) {
      console.log("User exists in auth OR check failed - not pending. foundInAuth=", foundInAuth, "authCheckFailed=", authCheckFailed, "profileError=", profileError);
      return new Response(
        JSON.stringify({ pending: false, error: "Account already exists" }),
        { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Look up an existing (possibly expired) verification record for this email
    const { data: existing } = await supabase
      .from("verification_codes")
      .select("*")
      .eq("email", normalizedEmail)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    // If there's no existing record we can't infer pending — but the user may have
    // started a signup that expired and was cleaned up. Still create a fresh code
    // using their submitted credentials so they can complete signup.
    const fullName = existing?.full_name || normalizedEmail.split("@")[0];
    const selectedStore = existing?.selected_store || null;

    // If we have an existing record, the password must match what was originally used.
    // (We never hashed it; verify-code uses it to create the auth user.) If mismatch,
    // we still send a code but using the NEWLY supplied password so login works.
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Wipe old codes for this email and insert fresh
    await supabase.from("verification_codes").delete().eq("email", normalizedEmail);

    const { error: insertError } = await supabase.from("verification_codes").insert({
      email: normalizedEmail,
      code,
      full_name: fullName,
      password_hash: password,
      selected_store: selectedStore,
      expires_at: expiresAt.toISOString(),
    });

    if (insertError) {
      console.error("Error storing verification code:", insertError);
      return new Response(
        JSON.stringify({ error: "Failed to generate verification code" }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Send the email
    const emailResponse = await resend.emails.send({
      from: "Kota Kings SA <noreply@gsv-kotahub.online>",
      to: [normalizedEmail],
      subject: "Complete your Kota Kings SA sign up",
      html: `
        <!DOCTYPE html>
        <html>
        <body style="font-family: Arial, sans-serif; background-color: #f9f5f0; margin: 0; padding: 20px;">
          <div style="max-width: 500px; margin: 0 auto; background: linear-gradient(135deg, #e85d04, #f7b32b); border-radius: 20px; overflow: hidden;">
            <div style="padding: 40px 30px; text-align: center;">
              <h1 style="color: white; margin: 0 0 10px 0; font-size: 28px;">Kota Kings SA</h1>
              <p style="color: rgba(255,255,255,0.9); margin: 0; font-size: 14px;">Finish creating your account</p>
            </div>
            <div style="background: white; padding: 40px 30px; text-align: center;">
              <h2 style="color: #333; margin: 0 0 20px 0; font-size: 22px;">Hi ${fullName}! 👋</h2>
              <p style="color: #666; font-size: 16px; line-height: 1.6; margin: 0 0 30px 0;">
                We noticed you didn't finish verifying your email. Use the code below to complete sign up and access your account:
              </p>
              <div style="background: linear-gradient(135deg, #e85d04, #f7b32b); border-radius: 15px; padding: 25px; margin: 0 0 30px 0;">
                <span style="font-size: 36px; font-weight: bold; color: white; letter-spacing: 8px;">${code}</span>
              </div>
              <p style="color: #999; font-size: 14px; margin: 0;">This code expires in <strong>10 minutes</strong>.</p>
            </div>
          </div>
        </body>
        </html>
      `,
    });

    if (emailResponse.error) {
      console.error("Resend error:", emailResponse.error);
      await supabase.from("verification_codes").delete().eq("email", normalizedEmail);
      return new Response(
        JSON.stringify({ error: "Failed to send verification email." }),
        { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    return new Response(
      JSON.stringify({
        pending: true,
        success: true,
        fullName,
        selectedStore,
      }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  } catch (error: any) {
    console.error("Error in resume-pending-signup:", error);
    return new Response(
      JSON.stringify({ error: error.message || "Failed to resume signup" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
