import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const FROM_EMAIL = "Kota Kings SA <noreply@gsv-kotahub.online>";

async function sendEmail(to: string, subject: string, html: string) {
  if (!RESEND_API_KEY) return;
  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from: FROM_EMAIL, to, subject, html }),
    });
  } catch (e) {
    console.error("email send failed", e);
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
  const now = Date.now();
  const DAY = 24 * 60 * 60 * 1000;
  const warnCutoff = new Date(now - 12 * DAY).toISOString();
  const removeCutoff = new Date(now - 14 * DAY).toISOString();

  const summary = { warned: 0, removed: 0, errors: [] as string[] };

  try {
    // 1. Send warning emails (12+ days inactive, not yet warned)
    const { data: toWarn, error: warnErr } = await supabase
      .from("vendors")
      .select("id, business_name, email, owner_name, last_activity_at")
      .eq("status", "approved")
      .lte("last_activity_at", warnCutoff)
      .is("inactivity_warning_sent_at", null);

    if (warnErr) summary.errors.push(`warn query: ${warnErr.message}`);

    for (const v of toWarn || []) {
      if (v.email) {
        const daysLeft = Math.max(
          1,
          Math.ceil((new Date(v.last_activity_at).getTime() + 14 * DAY - now) / DAY),
        );
        await sendEmail(
          v.email,
          `⚠️ Your store "${v.business_name}" will be removed soon`,
          `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111">
            <h2 style="color:#ea580c">Action required: Your store is inactive</h2>
            <p>Hi ${v.owner_name || "there"},</p>
            <p><strong>${v.business_name}</strong> has been inactive on Kota Kings SA for over 12 days.</p>
            <div style="background:#fff7ed;border-left:3px solid #ea580c;padding:12px;margin:16px 0;border-radius:4px">
              <strong>⚠️ Your store will be automatically removed in approximately ${daysLeft} day(s)</strong> if no activity is detected.
            </div>
            <p>To keep your store active, simply sign in and manage your menu, orders, settings, or store profile.</p>
            <p style="margin-top:20px"><a href="https://kota-kings.lovable.app/#/auth" style="background:#16a34a;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px;display:inline-block">Sign in to keep your store</a></p>
            <p style="color:#666;font-size:12px;margin-top:24px">Kota Kings SA — 14-Day Activity Policy</p>
          </div>`,
        );
      }
      await supabase
        .from("vendors")
        .update({ inactivity_warning_sent_at: new Date().toISOString() })
        .eq("id", v.id);
      summary.warned++;
    }

    // 2. Remove vendors inactive >14 days
    const { data: toRemove, error: removeQueryErr } = await supabase
      .from("vendors")
      .select("id, business_name, email, owner_name")
      .eq("status", "approved")
      .lte("last_activity_at", removeCutoff);

    if (removeQueryErr) summary.errors.push(`remove query: ${removeQueryErr.message}`);

    for (const v of toRemove || []) {
      // Cleanup dependent rows first
      await supabase.from("vendor_roles").delete().eq("vendor_id", v.id);
      await supabase.from("vendor_settings").delete().eq("vendor_id", v.id);
      await supabase.from("menu_items").delete().eq("vendor_id", v.id);
      await supabase.from("load_shedding_schedules").delete().eq("vendor_id", v.id);
      await supabase.from("contact_messages").delete().eq("vendor_id", v.id);
      await supabase.from("business_applications").delete().eq("vendor_id", v.id);

      const { error: delErr } = await supabase.from("vendors").delete().eq("id", v.id);
      if (delErr) {
        summary.errors.push(`delete ${v.id}: ${delErr.message}`);
        continue;
      }

      if (v.email) {
        await sendEmail(
          v.email,
          `Your store "${v.business_name}" has been removed`,
          `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111">
            <h2 style="color:#c1272d">Store removed due to inactivity</h2>
            <p>Hi ${v.owner_name || "there"},</p>
            <p><strong>${v.business_name}</strong> has been automatically unregistered and removed from Kota Kings SA after 14 days of inactivity, in line with our 14-Day Activity Policy.</p>
            <p>You're welcome to re-register your business at any time.</p>
            <p style="margin-top:20px"><a href="https://kota-kings.lovable.app/#/register-business" style="background:#16a34a;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px;display:inline-block">Register again</a></p>
            <p style="color:#666;font-size:12px;margin-top:24px">Kota Kings SA</p>
          </div>`,
        );
      }
      summary.removed++;
    }

    return new Response(JSON.stringify({ ok: true, ...summary }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("remove-inactive-vendors error", e);
    return new Response(JSON.stringify({ ok: false, error: String(e), ...summary }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
