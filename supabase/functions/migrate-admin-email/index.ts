import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const NEW_EMAIL = "admin@bluedots.com";
const PASSWORD = "456789";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Check if user already exists
    const { data: users, error: listError } = await supabaseAdmin.auth.admin.listUsers({
      perPage: 1000,
    });

    if (listError) throw listError;

    const existing = users.users.find((u) => u.email === NEW_EMAIL);

    if (existing) {
      // Ensure admin role exists
      const { data: roles } = await supabaseAdmin
        .from("user_roles")
        .select("id")
        .eq("user_id", existing.id)
        .eq("role", "admin");

      if (!roles || roles.length === 0) {
        await supabaseAdmin.from("user_roles").insert({ user_id: existing.id, role: "admin" });
      }

      return new Response(
        JSON.stringify({ ok: true, message: "Admin already exists", userId: existing.id }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Create user
    const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email: NEW_EMAIL,
      password: PASSWORD,
      email_confirm: true,
    });

    if (createError) throw createError;

    // Assign admin role
    const { error: roleError } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: created.user.id, role: "admin" });

    if (roleError) throw roleError;

    return new Response(
      JSON.stringify({ ok: true, userId: created.user.id, email: created.user.email }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    return new Response(
      JSON.stringify({ error: e.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
