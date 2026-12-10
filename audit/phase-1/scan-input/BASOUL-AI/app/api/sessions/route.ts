import { z } from "zod";
import { createAIStorageClient } from "@/packages/ai-storage/server";
import { requireCanonicalTenantRequest, tenantContextFailure } from "@/packages/tenant-context/server";

export const runtime = "nodejs";
const createSchema = z.object({ title: z.string().trim().min(1).max(160).default("New conversation"), privateSession: z.boolean().default(false) });

export async function GET(request: Request) {
  try {
    const tenant = await requireCanonicalTenantRequest(request);
    const client = createAIStorageClient(process.env, request.headers.get("authorization") ?? "");
    const sessionId = new URL(request.url).searchParams.get("session_id");
    if (sessionId) {
      const { data, error } = await client.from("ai_messages").select("id,session_id,role,content,provider,created_at").eq("organization_id", tenant.organizationId).eq("user_id", tenant.authUserId).eq("session_id", sessionId).order("created_at");
      if (error) throw error;
      return Response.json({ messages: data }, { headers: { "cache-control": "no-store" } });
    }
    const { data, error } = await client.from("ai_sessions").select("id,title,status,private_session,created_at,updated_at").eq("organization_id", tenant.organizationId).eq("user_id", tenant.authUserId).order("updated_at", { ascending: false }).limit(50);
    if (error) throw error;
    return Response.json({ sessions: data }, { headers: { "cache-control": "no-store" } });
  } catch (error) { return tenantContextFailure(error); }
}

export async function POST(request: Request) {
  try {
    const tenant = await requireCanonicalTenantRequest(request);
    const parsed = createSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) return Response.json({ error: "Invalid session" }, { status: 400 });
    const client = createAIStorageClient(process.env, request.headers.get("authorization") ?? "");
    const { data, error } = await client.from("ai_sessions").insert({ organization_id: tenant.organizationId, user_id: tenant.authUserId, title: parsed.data.title, private_session: parsed.data.privateSession }).select("id,title,status,private_session,created_at,updated_at").single();
    if (error) throw error;
    return Response.json({ session: data }, { status: 201 });
  } catch (error) { return tenantContextFailure(error); }
}

export async function DELETE(request: Request) {
  try {
    const tenant = await requireCanonicalTenantRequest(request);
    const body = await request.json().catch(() => null);
    if (!body?.id) return Response.json({ error: "Session id required" }, { status: 400 });
    const client = createAIStorageClient(process.env, request.headers.get("authorization") ?? "");
    const { data, error } = await client.from("ai_sessions").delete().eq("id", body.id).eq("organization_id", tenant.organizationId).eq("user_id", tenant.authUserId).select("id");
    if (error) throw error;
    return Response.json({ deleted: data.length });
  } catch (error) { return tenantContextFailure(error); }
}
