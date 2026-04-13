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
    const { businessName, businessAddress, businessPhone, businessDescription, ownerEmail, ownerName, userId } = await req.json();

    if (!businessName || !ownerEmail) {
      return new Response(
        JSON.stringify({ error: "Business name and owner email are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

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
      email: ownerEmail,
      owner_name: ownerName || null,
      owner_id: userId || null,
      slug: slug + "-" + Date.now(),
      status: "pending",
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
      // Send push notification to admin
      try {
        await supabase.functions.invoke("send-push-notification", {
          body: {
            userId: adminProfile.user_id,
            title: "📋 New Business Registration",
            body: `${businessName} (${ownerEmail}) wants to join the platform. Review their application.`,
          },
        });
      } catch (pushErr) {
        console.error("Failed to send push notification:", pushErr);
        // Don't fail the whole request if push fails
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
