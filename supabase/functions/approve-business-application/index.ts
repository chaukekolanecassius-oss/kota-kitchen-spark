import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const BodySchema = z.object({
  applicationId: z.string().uuid(),
});

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || `vendor-${Date.now()}`;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.flatten().fieldErrors }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const authHeader = req.headers.get("Authorization") ?? "";
    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userErr } = await supabase.auth.getUser(token);
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const adminUser = userData.user;
    const adminEmail = (adminUser.email || "").toLowerCase();
    const { data: adminRole } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", adminUser.id)
      .eq("role", "admin")
      .maybeSingle();

    if (!adminRole && adminEmail !== "chaukekolanecassius@gmail.com") {
      return new Response(JSON.stringify({ error: "Only admins can approve applications" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: app, error: appErr } = await supabase
      .from("business_applications")
      .select("*")
      .eq("id", parsed.data.applicationId)
      .maybeSingle();

    if (appErr || !app) {
      return new Response(JSON.stringify({ error: "Application not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const normalizedEmail = (app.email || "").trim().toLowerCase();
    let ownerId: string | null = app.user_id ?? null;
    if (!ownerId && normalizedEmail) {
      const { data: usersList } = await supabase.auth.admin.listUsers();
      ownerId = usersList?.users?.find((u) => (u.email || "").toLowerCase() === normalizedEmail)?.id ?? null;
    }

    let vendorId: string | null = app.vendor_id ?? null;
    let vendorExists = false;

    if (vendorId) {
      const { data: existingVendor } = await supabase
        .from("vendors")
        .select("id")
        .eq("id", vendorId)
        .maybeSingle();
      vendorExists = !!existingVendor;
    }

    const vendorPayload = {
      business_name: app.business_name,
      email: normalizedEmail,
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
      status: "approved",
      owner_id: ownerId,
      updated_at: new Date().toISOString(),
    };

    if (vendorExists && vendorId) {
      const { error: vendorUpdateErr } = await supabase
        .from("vendors")
        .update(vendorPayload)
        .eq("id", vendorId);
      if (vendorUpdateErr) throw vendorUpdateErr;
    } else {
      const { data: insertedVendor, error: vendorInsertErr } = await supabase
        .from("vendors")
        .insert({
          ...vendorPayload,
          slug: `${slugify(app.business_name)}-${Date.now()}`,
        })
        .select("id")
        .single();
      if (vendorInsertErr) throw vendorInsertErr;
      vendorId = insertedVendor.id;
    }

    const { error: updateAppErr } = await supabase
      .from("business_applications")
      .update({
        status: "approved",
        vendor_id: vendorId,
        user_id: ownerId,
        reviewed_at: new Date().toISOString(),
        reviewed_by: adminUser.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", app.id);
    if (updateAppErr) throw updateAppErr;

    if (ownerId && vendorId) {
      const { error: roleErr } = await supabase
        .from("vendor_roles")
        .upsert({ user_id: ownerId, vendor_id: vendorId, role: "owner" }, { onConflict: "user_id,vendor_id" } as any);
      if (roleErr) throw roleErr;
    }

    let notificationResult: unknown = null;
    if (vendorId) {
      const { data, error } = await supabase.functions.invoke("notify-business-application", {
        body: { event: "approved", vendorId },
      });
      notificationResult = error ? { error: error.message } : data;
      if (error) console.error("Approval notification failed", error);
    }

    return new Response(JSON.stringify({ success: true, vendorId, ownerId, notificationResult }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("approve-business-application error", error);
    return new Response(JSON.stringify({ error: error?.message ?? "Approval failed" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
