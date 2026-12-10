import { createAIStorageClient } from "@/packages/ai-storage/server";
import { createPersonalityProfile, migratePersonalityProfile } from "@/packages/personality";
import { requireCanonicalTenantRequest, tenantContextFailure } from "@/packages/tenant-context/server";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const tenant = await requireCanonicalTenantRequest(request);
    const client = createAIStorageClient(process.env, request.headers.get("authorization") ?? "");
    const { data, error } = await client.from("ai_personality_profiles").select("mode,preferences,updated_at").eq("organization_id", tenant.organizationId).eq("user_id", tenant.authUserId).maybeSingle();
    if (error) throw error;
    const profile = data ? createPersonalityProfile({ mode: data.mode, preferences: data.preferences }) : createPersonalityProfile();
    return Response.json({ profile: { ...profile, updatedAt: data?.updated_at ?? profile.updatedAt }, immutableCore: true }, { headers: { "cache-control": "no-store" } });
  } catch (error) { return tenantContextFailure(error); }
}

export async function PUT(request: Request) {
  try {
    const tenant = await requireCanonicalTenantRequest(request);
    const profile = migratePersonalityProfile(await request.json().catch(() => null));
    const client = createAIStorageClient(process.env, request.headers.get("authorization") ?? "");
    const { error } = await client.from("ai_personality_profiles").upsert({ organization_id: tenant.organizationId, user_id: tenant.authUserId, mode: profile.mode, preferences: profile.preferences, schema_version: profile.schemaVersion, updated_at: profile.updatedAt }, { onConflict: "organization_id,user_id" });
    if (error) throw error;
    return Response.json({ profile, immutableCore: true });
  } catch (error) { return tenantContextFailure(error); }
}
