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
    const {
      businessName,
      businessAddress,
      businessPhone,
      businessDescription,
      ownerEmail,
      ownerName,
      userId,
    } = await req.json();

    if (!businessName || !ownerEmail) {
      return new Response(
        JSON.stringify({ error: "Business name and owner email are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const normalizedEmail = String(ownerEmail).trim().toLowerCase();

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // If userId wasn't provided, try to look it up by email so we can link the vendor.
    let resolvedUserId: string | null = userId || null;
    if (!resolvedUserId) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("user_id")
        .ilike("email", normalizedEmail)
        .maybeSingle();
      if (profile?.user_id) resolvedUserId = profile.user_id;
    }

    // Avoid creating duplicate pending vendors for the same email
    const { data: existingVendor } = await supabase
      .from("vendors")
      .select("id, status")
      .ilike("email", normalizedEmail)
      .maybeSingle();

    if (existingVendor) {
      console.log("Vendor already exists for email", normalizedEmail, existingVendor);
      return new Response(
        JSON.stringify({ success: true, alreadyExists: true }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create slug from business name
    const slug = businessName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    // Insert vendor with pending status
    const { error: vendorError } = await supabase.from("vendors").insert({
      business_name: businessName,
      address: businessAddress || null,
      phone: businessPhone || null,
      description: businessDescription || null,
      email: normalizedEmail,
      owner_name: ownerName || null,
      owner_id: resolvedUserId,
      slug: slug + "-" + Date.now(),
      status: "pending",
      business_credentials_claimed: false,
    });

    if (vendorError) {
      console.error("Error creating vendor:", vendorError);
      return new Response(
        JSON.stringify({ error: "Failed to register business" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Look up admin profile for push notification
    const adminEmail = "chaukekolanecassius@gmail.com";
    const { data: adminProfile } = await supabase
      .from("profiles")
      .select("user_id")
      .eq("email", adminEmail)
      .maybeSingle();

    if (adminProfile?.user_id) {
      try {
        await supabase.functions.invoke("send-push-notification", {
          body: {
            userId: adminProfile.user_id,
            title: "📋 New Business Registration",
            body: `${businessName} (${normalizedEmail}) wants to join the platform. Review their application.`,
          },
        });
      } catch (pushErr) {
        console.error("Failed to send push notification:", pushErr);
      }
    }

    return new Response(
      JSON.stringify({ success: true }),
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
