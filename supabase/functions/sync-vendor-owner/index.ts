import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || `vendor-${Date.now()}`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Authenticate caller from JWT
    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const user = userData.user;
    const email = (user.email || "").toLowerCase();
    if (!email) {
      return new Response(JSON.stringify({ linked: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Repair approved applications that have a missing/deleted vendor row.
    const { data: approvedApps, error: appsErr } = await supabase
      .from("business_applications")
      .select("id, vendor_id, business_name, owner_name, email, phone, category, description, province, town, address, landmark, delivery_available, min_order, delivery_fee, whatsapp_number, instagram_url, facebook_url, tiktok_url, logo_url, photo_urls, operating_hours")
      .eq("status", "approved")
      .ilike("email", email);

    if (appsErr) {
      console.error("approved application lookup err", appsErr);
      return new Response(JSON.stringify({ error: appsErr.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    for (const app of approvedApps ?? []) {
      let vendorExists = false;
      if (app.vendor_id) {
        const { data: existingVendor } = await supabase
          .from("vendors")
          .select("id")
          .eq("id", app.vendor_id)
          .maybeSingle();
        vendorExists = !!existingVendor;
      }

      if (!vendorExists) {
        const { data: insertedVendor, error: insertErr } = await supabase
          .from("vendors")
          .insert({
            business_name: app.business_name,
            slug: `${slugify(app.business_name)}-${Date.now()}`,
            email,
            phone: app.phone,
            owner_name: app.owner_name,
            category: app.category,
            description: app.description,
            province: app.province,
            town: app.town,
            address: app.address,
            landmark: app.landmark,
            delivery_available: app.delivery_available ?? false,
            min_order: app.min_order ?? 0,
            delivery_fee: app.delivery_fee ?? 0,
            whatsapp_number: app.whatsapp_number,
            instagram_url: app.instagram_url,
            facebook_url: app.facebook_url,
            tiktok_url: app.tiktok_url,
            logo_url: app.logo_url,
            photo_urls: app.photo_urls ?? [],
            opening_hours_text: app.operating_hours,
            owner_id: user.id,
            status: "approved",
          })
          .select("id")
          .single();

        if (!insertErr && insertedVendor?.id) {
          await supabase
            .from("business_applications")
            .update({ vendor_id: insertedVendor.id, user_id: user.id })
            .eq("id", app.id);
        } else if (insertErr) {
          console.error("approved vendor repair insert err", insertErr);
        }
      } else if (app.vendor_id) {
        await supabase
          .from("business_applications")
          .update({ user_id: user.id })
          .eq("id", app.id)
          .is("user_id", null);
      }
    }

    // Find any approved vendor matching this user's email
    const { data: vendors, error: vErr } = await supabase
      .from("vendors")
      .select("id, owner_id, status, email")
      .eq("status", "approved")
      .ilike("email", email);

    if (vErr) {
      console.error("vendor lookup err", vErr);
      return new Response(JSON.stringify({ error: vErr.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let linked = 0;
    for (const v of vendors ?? []) {
      // Always insert vendor_role idempotently for any matching vendor
      const { error: roleErr } = await supabase
        .from("vendor_roles")
        .upsert({ user_id: user.id, vendor_id: v.id, role: "owner" }, { onConflict: "user_id,vendor_id" } as any);
      if (roleErr) {
        // Fallback: ignore unique violation
        console.warn("role upsert warn", roleErr.message);
      } else {
        linked++;
      }

      // Set owner_id if missing
      if (!v.owner_id) {
        await supabase.from("vendors").update({ owner_id: user.id }).eq("id", v.id);
      }
    }

    return new Response(JSON.stringify({ linked, email, vendor_count: vendors?.length ?? 0, repaired_applications: approvedApps?.length ?? 0 }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e: any) {
    console.error("sync-vendor-owner error", e);
    return new Response(JSON.stringify({ error: e?.message ?? "unknown" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
