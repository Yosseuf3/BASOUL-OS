import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  CANONICAL_ORGANIZATION_HEADER,
  TenantContextError,
  requireCanonicalTenantContext,
  type CanonicalIdentity,
  type CanonicalMembership,
  type CanonicalRole,
  type CanonicalTenantAuthority,
  type CanonicalTenantContext,
} from ".";

const roles = new Set<CanonicalRole>(["owner", "admin", "member", "viewer"]);

export class SupabaseCanonicalTenantAuthority implements CanonicalTenantAuthority {
  private readonly client: SupabaseClient;
  constructor(client: SupabaseClient) { this.client = client; }

  async authenticate(accessToken: string): Promise<CanonicalIdentity | null> {
    const { data: auth, error: authError } = await this.client.auth.getUser(accessToken);
    if (authError || !auth.user) return null;
    return { authUserId: auth.user.id };
  }

  async findMembership(userId: string, organizationId: string): Promise<CanonicalMembership | null> {
    const { data, error } = await this.client.from("organization_memberships").select("user_id,organization_id,role,status").eq("user_id", userId).eq("organization_id", organizationId).eq("status", "active").maybeSingle();
    if (error || !data) return null;
    const row = data as Record<string, unknown>;
    const role = String(row.role ?? "").toLowerCase() as CanonicalRole;
    if (!roles.has(role)) return null;
    const active = String(row.status ?? "").toLowerCase() === "active";
    return { userId: String(row.user_id), organizationId: String(row.organization_id), role, active };
  }

  async organizationExists(organizationId: string): Promise<boolean> {
    const { data, error } = await this.client.from("organizations").select("id").eq("id", organizationId).maybeSingle();
    return !error && Boolean(data);
  }
}

export function createCanonicalTenantAuthority(env: NodeJS.ProcessEnv, authorization: string): CanonicalTenantAuthority {
  const url = env.BASOUL_CANONICAL_SUPABASE_URL ?? env.R1_SUPABASE_URL;
  const key = env.BASOUL_CANONICAL_SUPABASE_PUBLISHABLE_KEY ?? env.R1_SUPABASE_PUBLISHABLE_KEY;
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!url || !key) throw new TenantContextError("canonical_authority_unavailable", 503);
  return new SupabaseCanonicalTenantAuthority(createClient(url, key, {
    global: token ? { headers: { Authorization: `Bearer ${token}` } } : undefined,
    auth: { persistSession: false, autoRefreshToken: false },
  }));
}

export async function requireCanonicalTenantRequest(request: Request): Promise<CanonicalTenantContext> {
  const authorization = request.headers.get("authorization") ?? "";
  return requireCanonicalTenantContext({
    authorization,
    organizationId: request.headers.get(CANONICAL_ORGANIZATION_HEADER),
    assertedAuthUserId: request.headers.get("x-r1-user-id"),
  }, createCanonicalTenantAuthority(process.env, authorization));
}

export function tenantContextFailure(error: unknown): Response {
  const headers = { "cache-control": "private, no-store" };
  if (error instanceof TenantContextError) return Response.json({ error: error.code }, { status: error.status, headers });
  return Response.json({ error: "tenant_authority_failed_closed" }, { status: 503, headers });
}

export async function canonicalTenantGate(request: Request): Promise<Response | null> {
  try { await requireCanonicalTenantRequest(request); return null; } catch (error) { return tenantContextFailure(error); }
}
