import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { vendorId, decision } = await req.json();

    if (!vendorId || !decision) {
      return new Response(
        JSON.stringify({ error: "vendorId and decision are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Get vendor details
    const { data: vendor, error: vendorError } = await supabase
      .from("vendors")
      .select("business_name, email, owner_name, owner_id")
      .eq("id", vendorId)
      .single();

    if (vendorError || !vendor) {
      return new Response(
        JSON.stringify({ error: "Vendor not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const isApproved = decision === "approved";
    const statusText = isApproved ? "approved" : "declined";

    const subject = isApproved
      ? `🎉 Your Business "${vendor.business_name}" Has Been Approved!`
      : `Business Registration Update - ${vendor.business_name}`;

    const emailBody = isApproved
      ? `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #16a34a;">Congratulations, ${vendor.owner_name || "Business Owner"}! 🎉</h2>
          <p>Your business <strong>${vendor.business_name}</strong> has been <strong>approved</strong> on the Kota Kings SA platform.</p>
          <p>You can now start managing your store, adding menu items, and receiving orders from customers.</p>
          <p>Log in to your account to get started!</p>
          <br/>
          <p>Welcome aboard,<br/><strong>Kota Kings SA Team</strong></p>
        </div>`
      : `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <h2 style="color: #dc2626;">Business Registration Update</h2>
          <p>Dear ${vendor.owner_name || "Business Owner"},</p>
          <p>After reviewing your application for <strong>${vendor.business_name}</strong>, we regret to inform you that your registration has been <strong>declined</strong> at this time.</p>
          <p>If you believe this was in error or would like more information, please contact us at chaukekolanecassius@gmail.com.</p>
          <br/>
          <p>Kind regards,<br/><strong>Kota Kings SA Team</strong></p>
        </div>`;

    // Send email via Resend
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const lovableApiKey = Deno.env.get("LOVABLE_API_KEY");

    if (resendApiKey && lovableApiKey && vendor.email) {
      try {
        const emailRes = await fetch("https://connector-gateway.lovable.dev/resend/emails", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${lovableApiKey}`,
            "X-Connection-Api-Key": resendApiKey,
          },
          body: JSON.stringify({
            from: "Kota Kings SA <noreply@gsv-kotahub.online>",
            to: [vendor.email],
            subject,
            html: emailBody,
          }),
        });
        const emailResult = await emailRes.json();
        console.log("Email sent:", emailResult);
      } catch (emailErr) {
        console.error("Failed to send email:", emailErr);
      }
    }

    // Send push notification to the vendor owner
    if (vendor.owner_id) {
      try {
        await supabase.functions.invoke("send-push-notification", {
          body: {
            userId: vendor.owner_id,
            title: isApproved
              ? "🎉 Business Approved!"
              : "📋 Business Registration Update",
            body: isApproved
              ? `Your business "${vendor.business_name}" has been approved! Log in to start managing your store.`
              : `Your business "${vendor.business_name}" registration has been declined. Contact us for more info.`,
          },
        });
      } catch (pushErr) {
        console.error("Failed to send push notification:", pushErr);
      }
    } else if (vendor.email) {
      // Try finding user by email in profiles
      const { data: profile } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("email", vendor.email)
        .maybeSingle();

      if (profile?.user_id) {
        try {
          await supabase.functions.invoke("send-push-notification", {
            body: {
              userId: profile.user_id,
              title: isApproved
                ? "🎉 Business Approved!"
                : "📋 Business Registration Update",
              body: isApproved
                ? `Your business "${vendor.business_name}" has been approved! Log in to start managing your store.`
                : `Your business "${vendor.business_name}" registration has been declined. Contact us for more info.`,
            },
          });
        } catch (pushErr) {
          console.error("Failed to send push notification:", pushErr);
        }
      }
    }

    return new Response(
      JSON.stringify({ success: true, status: statusText }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    console.error("Error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
