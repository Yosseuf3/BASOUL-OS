import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const APP_ORIGIN = "https://accounting.basoul.net";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\s+/i, "");
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authed = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
  const admin = createClient(url, service);
  const { data: { user }, error: userError } = await authed.auth.getUser(token);
  if (userError || !user) return new Response("Unauthorized", { status: 401 });
  const { invitation_id } = await req.json();
  if (!invitation_id) return new Response("Missing invitation_id", { status: 400 });
  const { data: invite, error } = await admin.from("organization_invitations").select("id,organization_id,email,role_id,token,status,expires_at,invited_by").eq("id", invitation_id).single();
  if (error || !invite) return new Response("Invitation not found", { status: 404 });
  if (invite.invited_by !== user.id || invite.status !== "pending") return new Response("Forbidden", { status: 403 });
  const { data: roleRows } = await admin.from("user_roles").select("roles(code)").eq("organization_id", invite.organization_id).eq("user_id", user.id);
  const codes = (roleRows || []).flatMap((r:any) => Array.isArray(r.roles) ? r.roles.map((x:any)=>x.code) : [r.roles?.code]).filter(Boolean);
  if (!codes.some((c:string)=>["owner","admin"].includes(c))) return new Response("Forbidden", { status: 403 });
  const redirectTo = `${APP_ORIGIN}/auth/callback?next=${encodeURIComponent(`/team/accept?token=${invite.token}`)}`;
  const { error: inviteError } = await admin.auth.admin.inviteUserByEmail(invite.email, { redirectTo });
  if (inviteError) return new Response(inviteError.message, { status: 400 });
  return Response.json({ ok: true });
});
