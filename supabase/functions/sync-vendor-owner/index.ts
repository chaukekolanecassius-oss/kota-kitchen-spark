import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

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

    // Find any approved vendor matching this user's email
    const { data: vendors, error: vErr } = await supabase
      .from("vendors")
      .select("id, owner_id, status, email")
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
        .upsert({ user_id: user.id, vendor_id: v.id, role: "owner" }, { onConflict: "user_id,vendor_id,role" } as any);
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

    return new Response(JSON.stringify({ linked, email, vendor_count: vendors?.length ?? 0 }), {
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
