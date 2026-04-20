import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "npm:zod@3.23.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const optionalText = z.string().trim().max(1000).optional().nullable();

const ApplicationSchema = z.object({
  userId: z.string().uuid().optional().nullable(),
  // password is provided when caller wants the function to ensure auth user exists
  password: z.string().min(8).max(72).optional().nullable(),
  ownerName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(255),
  phone: z.string().trim().min(3).max(20).optional().nullable(),
  businessName: z.string().trim().min(1).max(120),
  category: optionalText,
  description: optionalText,
  operatingHours: optionalText,
  province: optionalText,
  town: optionalText,
  address: optionalText,
  landmark: optionalText,
  deliveryAvailable: z.boolean().optional().default(false),
  minOrder: z.number().finite().min(0).optional().default(0),
  deliveryFee: z.number().finite().min(0).optional().default(0),
  whatsapp: optionalText,
  instagram: optionalText,
  facebook: optionalText,
  tiktok: optionalText,
  logoUrl: z.string().url().optional().nullable(),
  photoUrls: z.array(z.string().url()).max(8).optional().default([]),
});

const DraftBodySchema = z.object({
  mode: z.literal("draft"),
  sendReminder: z.boolean().optional().default(true),
  application: ApplicationSchema.partial({
    ownerName: true,
    phone: true,
    businessName: true,
  }).extend({
    email: z.string().trim().email().max(255),
  }),
});

const SubmitBodySchema = z.object({
  mode: z.literal("submit"),
  application: ApplicationSchema,
});

const BodySchema = z.discriminatedUnion("mode", [DraftBodySchema, SubmitBodySchema]);

const slugify = (value: string) =>
  value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "").slice(0, 60) || `vendor-${Date.now()}`;

const toNull = (value?: string | null) => {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: parsed.error.flatten() }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    const resendKey = Deno.env.get("RESEND_API_KEY");
    const app = parsed.data.application;
    const normalizedEmail = app.email.trim().toLowerCase();

    // ============ ENSURE AUTH USER EXISTS (submit mode only) ============
    let resolvedUserId: string | null = app.userId ?? null;
    if (parsed.data.mode === "submit" && app.password) {
      // Look up by email first
      try {
        const { data: list } = await supabase.auth.admin.listUsers();
        const existing = list?.users?.find(
          (u) => (u.email || "").toLowerCase() === normalizedEmail,
        );
        if (existing) {
          resolvedUserId = existing.id;
          // Update password so signup credentials always work for sign-in
          await supabase.auth.admin.updateUserById(existing.id, {
            password: app.password,
            email_confirm: true,
            user_metadata: { full_name: app.ownerName },
          });
        } else {
          const { data: created, error: createErr } = await supabase.auth.admin.createUser({
            email: normalizedEmail,
            password: app.password,
            email_confirm: true,
            user_metadata: { full_name: app.ownerName },
          });
          if (createErr) throw createErr;
          resolvedUserId = created.user?.id ?? null;
        }
      } catch (e: any) {
        console.error("Auth user provisioning failed:", e);
        return new Response(JSON.stringify({ error: e.message || "Failed to create account" }), {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const { data: existingApplication } = await supabase
      .from("business_applications")
      .select("id, vendor_id, status")
      .or(`email.eq.${normalizedEmail}${resolvedUserId ? `,user_id.eq.${resolvedUserId}` : ""}`)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    const baseApplication = {
      user_id: resolvedUserId ?? null,
      owner_name: toNull(app.ownerName) ?? "Business Owner",
      email: normalizedEmail,
      phone: toNull(app.phone),
      business_name: toNull(app.businessName) ?? "Untitled Business",
      category: toNull(app.category),
      description: toNull(app.description),
      province: toNull(app.province),
      town: toNull(app.town),
      address: toNull(app.address),
      landmark: toNull(app.landmark),
      operating_hours: toNull(app.operatingHours),
      delivery_available: app.deliveryAvailable ?? false,
      min_order: app.minOrder ?? 0,
      delivery_fee: app.deliveryFee ?? 0,
      whatsapp_number: toNull(app.whatsapp),
      instagram_url: toNull(app.instagram),
      facebook_url: toNull(app.facebook),
      tiktok_url: toNull(app.tiktok),
      logo_url: app.logoUrl ?? null,
      photo_urls: app.photoUrls ?? [],
      updated_at: new Date().toISOString(),
    };

    if (parsed.data.mode === "draft") {
      let applicationId = existingApplication?.id ?? null;

      if (existingApplication?.status === "draft") {
        await supabase
          .from("business_applications")
          .update({ ...baseApplication, status: "draft" })
          .eq("id", existingApplication.id);
      } else {
        const { data: insertedDraft, error: draftError } = await supabase
          .from("business_applications")
          .insert({ ...baseApplication, status: "draft" })
          .select("id")
          .single();

        if (draftError) throw draftError;
        applicationId = insertedDraft.id;
      }

      let reminderSent = false;
      if (parsed.data.sendReminder) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("user_id")
          .ilike("email", normalizedEmail)
          .maybeSingle();

        if (profile?.user_id) {
          await supabase.functions.invoke("send-push-notification", {
            body: {
              userId: profile.user_id,
              title: "📝 Finish your business application",
              body: "Your draft is saved — come back and complete your business registration.",
              url: "/register-business",
            },
          });
          reminderSent = true;
        }

        if (resendKey) {
          const { Resend } = await import("npm:resend@2.0.0");
          const resend = new Resend(resendKey);
          await resend.emails.send({
            from: "Kota Kings SA <noreply@gsv-kotahub.online>",
            to: [normalizedEmail],
            subject: "Complete your Kota Kings business application",
            html: `
              <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111">
                <h2 style="color:#c1272d;margin:0 0 12px">Your business application draft is saved</h2>
                <p>Hi ${toNull(app.ownerName) || "there"},</p>
                <p>We saved your draft for <strong>${toNull(app.businessName) || "your business"}</strong>.</p>
                <p>You can come back any time and finish the application.</p>
                <p style="margin-top:20px"><a href="https://kota-kings.lovable.app/#/register-business" style="background:#c1272d;color:#fff;padding:10px 16px;text-decoration:none;border-radius:6px;display:inline-block">Finish Application</a></p>
              </div>`,
          });
          reminderSent = true;
        }
      }

      return new Response(JSON.stringify({ success: true, applicationId, reminderSent }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const vendorPayload = {
      business_name: app.businessName.trim(),
      slug: existingApplication?.vendor_id ? undefined : `${slugify(app.businessName)}-${Date.now()}`,
      email: normalizedEmail,
      phone: toNull(app.phone),
      owner_name: toNull(app.ownerName),
      description: toNull(app.description),
      category: toNull(app.category),
      opening_hours_text: toNull(app.operatingHours),
      province: toNull(app.province),
      town: toNull(app.town),
      address: toNull(app.address),
      landmark: toNull(app.landmark),
      location: [toNull(app.town), toNull(app.province)].filter(Boolean).join(", ") || null,
      delivery_available: app.deliveryAvailable ?? false,
      min_order: app.minOrder ?? 0,
      delivery_fee: app.deliveryFee ?? 0,
      whatsapp_number: toNull(app.whatsapp),
      instagram_url: toNull(app.instagram),
      facebook_url: toNull(app.facebook),
      tiktok_url: toNull(app.tiktok),
      logo_url: app.logoUrl ?? null,
      photo_urls: app.photoUrls ?? [],
      status: "pending",
      owner_id: resolvedUserId ?? null,
      updated_at: new Date().toISOString(),
    };

    let vendorId = existingApplication?.vendor_id ?? null;
    if (vendorId) {
      const { error: vendorUpdateError } = await supabase
        .from("vendors")
        .update(vendorPayload)
        .eq("id", vendorId);
      if (vendorUpdateError) throw vendorUpdateError;
    } else {
      const { data: insertedVendor, error: vendorInsertError } = await supabase
        .from("vendors")
        .insert(vendorPayload)
        .select("id")
        .single();
      if (vendorInsertError) throw vendorInsertError;
      vendorId = insertedVendor.id;
    }

    let applicationId = existingApplication?.id ?? null;
    if (applicationId) {
      await supabase
        .from("business_applications")
        .update({ ...baseApplication, status: "pending", vendor_id: vendorId, admin_notes: null, reviewed_at: null, reviewed_by: null })
        .eq("id", applicationId);
    } else {
      const { data: insertedApplication, error: applicationError } = await supabase
        .from("business_applications")
        .insert({ ...baseApplication, status: "pending", vendor_id: vendorId })
        .select("id")
        .single();
      if (applicationError) throw applicationError;
      applicationId = insertedApplication.id;
    }

    // Link vendor owner role using resolvedUserId (no need to wait for profile)
    if (resolvedUserId && vendorId) {
      await supabase.from("vendor_roles").upsert(
        {
          user_id: resolvedUserId,
          vendor_id: vendorId,
          role: "owner",
        },
        { onConflict: "user_id,vendor_id,role" },
      );
    }

    if (vendorId) {
      await supabase.functions.invoke("notify-business-application", {
        body: { event: "submitted", vendorId },
      });
    }

    return new Response(JSON.stringify({ success: true, vendorId, applicationId, userId: resolvedUserId }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error: any) {
    console.error("submit-business-application error:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
