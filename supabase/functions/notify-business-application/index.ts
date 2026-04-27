import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

type EventType = "submitted" | "approved" | "rejected";

interface Body {
  event: EventType;
  vendorId: string;
  adminNotes?: string;
}

const SUPER_ADMIN_EMAIL = "chaukekolanecassius@gmail.com";

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );
    const resendKey = Deno.env.get("RESEND_API_KEY");
    const resend = resendKey ? new Resend(resendKey) : null;

    const { event, vendorId, adminNotes } = (await req.json()) as Body;

    if (!event || !vendorId) {
      return new Response(JSON.stringify({ error: "event and vendorId required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch the vendor. If the stored vendor row was deleted, fall back to the
    // approved application so the applicant still gets email/push notifications.
    let { data: vendor, error: vErr } = await supabase
      .from("vendors")
      .select("id, business_name, email, owner_name, town, province")
      .eq("id", vendorId)
      .maybeSingle();

    if (vErr) console.error("Vendor lookup error", vErr);

    if (!vendor) {
      const { data: appFallback, error: appErr } = await supabase
        .from("business_applications")
        .select("vendor_id, business_name, email, owner_name, town, province")
        .eq("vendor_id", vendorId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!appErr && appFallback) {
        vendor = { id: vendorId, ...appFallback } as any;
      }
    }

    if (!vendor) {
      console.error("Vendor/application not found", vErr);
      return new Response(JSON.stringify({ error: "Vendor not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const ownerEmail = (vendor.email || "").toLowerCase();

    // Find the applicant's user_id (if they have an account)
    let applicantUserId: string | null = null;
    if (ownerEmail) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("user_id")
        .ilike("email", ownerEmail)
        .maybeSingle();
      applicantUserId = profile?.user_id ?? null;

      if (!applicantUserId) {
        try {
          const { data: usersList } = await supabase.auth.admin.listUsers();
          applicantUserId = usersList?.users?.find((u) => (u.email || "").toLowerCase() === ownerEmail)?.id ?? null;
        } catch (e) {
          console.warn("Could not look up applicant auth user", e);
        }
      }
    }

    // Build messages per event
    let subject = "";
    let html = "";
    let pushTitle = "";
    let pushBody = "";
    let pushUrl = "/application-status";

    if (event === "submitted") {
      subject = `Application received — ${vendor.business_name}`;
      html = `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111">
          <h2 style="color:#c1272d;margin:0 0 12px">Thanks, ${vendor.owner_name || "there"}!</h2>
          <p>We've received your application for <strong>${vendor.business_name}</strong>.</p>
          <p>Our team will review it shortly. You'll get an email as soon as a decision is made.</p>
          <p style="margin-top:20px"><a href="https://kota-kings.lovable.app/#/application-status" style="background:#c1272d;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px;display:inline-block">View Application Status</a></p>
          <p style="color:#666;font-size:12px;margin-top:24px">Kota Kings SA</p>
        </div>`;
      pushTitle = "📝 Application received";
      pushBody = `Your application for ${vendor.business_name} is under review.`;
    } else if (event === "approved") {
      subject = `🎉 ${vendor.business_name} has been approved!`;
      html = `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111">
          <h2 style="color:#16a34a;margin:0 0 12px">Congratulations, ${vendor.owner_name || "there"}!</h2>
          <p><strong>${vendor.business_name}</strong> has been approved on Kota Kings SA.</p>
          <div style="background:#fef9c3;border-left:3px solid #ca8a04;padding:12px;margin:16px 0;border-radius:4px">
            <strong>⚠️ Important — please sign out and sign back in</strong><br/>
            Use the same email and password you registered with. Once you sign back in, you'll see your <strong>My Store</strong>, <strong>Order Management</strong>, <strong>Loyalty Rewards</strong>, and <strong>Redeem Reward</strong> pages in your account.
          </div>
          <div style="background:#fff7ed;border-left:3px solid #ea580c;padding:12px;margin:16px 0;border-radius:4px">
            <strong>⚠️ 14-Day Activity Policy</strong><br/>
            Stores that remain inactive for more than <strong>14 days</strong> after registration will be automatically unregistered and removed from the Kota Kings SA platform. Please start managing your menu, orders, or store profile within this period to keep your store active.
          </div>
          <p style="margin-top:20px"><a href="https://kota-kings.lovable.app/#/auth" style="background:#16a34a;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px;display:inline-block">Sign in to your store</a></p>
          <p style="color:#666;font-size:12px;margin-top:24px">Kota Kings SA</p>
        </div>`;
      pushTitle = "🎉 Business approved!";
      pushBody = `${vendor.business_name} is approved. Please sign out and sign back in to access your store.`;
      pushUrl = "/auth";
    } else if (event === "rejected") {
      subject = `Update on your ${vendor.business_name} application`;
      const notesHtml = adminNotes
        ? `<div style="background:#fef2f2;border-left:3px solid #c1272d;padding:12px;margin:16px 0;border-radius:4px"><strong>Admin notes:</strong><br/>${adminNotes.replace(/\n/g, "<br/>")}</div>`
        : "";
      html = `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111">
          <h2 style="color:#c1272d;margin:0 0 12px">Hi ${vendor.owner_name || "there"},</h2>
          <p>After review, we're unable to approve <strong>${vendor.business_name}</strong> at this time.</p>
          ${notesHtml}
          <p>You're welcome to update the details and resubmit.</p>
          <p style="margin-top:20px"><a href="https://kota-kings.lovable.app/#/application-status" style="background:#c1272d;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px;display:inline-block">View Details</a></p>
          <p style="color:#666;font-size:12px;margin-top:24px">Kota Kings SA</p>
        </div>`;
      pushTitle = "Application update";
      pushBody = `Your application for ${vendor.business_name} needs attention.`;
    }

    // Send email
    let emailSent = false;
    if (resend && ownerEmail) {
      try {
        await resend.emails.send({
          from: "Kota Kings SA <noreply@gsv-kotahub.online>",
          to: [ownerEmail],
          subject,
          html,
        });
        emailSent = true;
      } catch (e) {
        console.error("Resend error:", e);
      }
    }

    // Send push notification (if applicant has account)
    let pushSent = false;
    if (applicantUserId) {
      try {
        const { error: pushErr } = await supabase.functions.invoke("send-push-notification", {
          body: { userId: applicantUserId, title: pushTitle, body: pushBody, url: pushUrl },
        });
        if (!pushErr) pushSent = true;
      } catch (e) {
        console.error("Push error:", e);
      }
    }

    // On submission, also notify super admin via push
    if (event === "submitted") {
      try {
        const { data: adminProfile } = await supabase
          .from("profiles")
          .select("user_id")
          .ilike("email", SUPER_ADMIN_EMAIL)
          .maybeSingle();
        if (adminProfile?.user_id) {
          await supabase.functions.invoke("send-push-notification", {
            body: {
              userId: adminProfile.user_id,
              title: "🆕 New business application",
              body: `${vendor.business_name} (${vendor.town || "—"}) needs review.`,
              url: "/vendor-management",
            },
          });
        }
        // Email super admin too
        if (resend) {
          await resend.emails.send({
            from: "Kota Kings SA <noreply@gsv-kotahub.online>",
            to: [SUPER_ADMIN_EMAIL],
            subject: `New business application: ${vendor.business_name}`,
            html: `<div style="font-family:Arial,sans-serif;padding:20px"><h3>New application pending review</h3><p><strong>${vendor.business_name}</strong> by ${vendor.owner_name || "—"}<br/>${vendor.town || ""}, ${vendor.province || ""}<br/>${ownerEmail}</p><p><a href="https://kota-kings.lovable.app/#/vendor-management">Review now</a></p></div>`,
          });
        }
      } catch (e) {
        console.error("Admin notify error:", e);
      }
    }

    return new Response(JSON.stringify({ success: true, emailSent, pushSent }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 200,
    });
  } catch (err: any) {
    console.error("notify-business-application error:", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
