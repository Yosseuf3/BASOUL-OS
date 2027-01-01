import { supabase } from "../config/supabase";
import { hasMobilePermission, type MobilePermission, type MobileOrganizationRole } from "../permissions/organization";
import type { OrganizationContext } from "../organizations/context";
import { OrganizationAccessError } from "../organizations/operation";

export async function loadMobileOrganizations(userId: string): Promise<OrganizationContext[]> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data: identity, error: identityError } = await supabase.auth.getUser();
  if (identityError) throw new OrganizationAccessError("unverified", "Unable to verify authenticated account", identityError);
  if (identity.user?.id !== userId) throw new OrganizationAccessError("account_changed", "Authenticated account changed");
  const { data, error } = await supabase.from("organization_memberships")
    .select("organization_id,role,organizations!inner(id,name,logo_path)")
    .eq("user_id", userId).eq("status", "active").order("organization_id");
  if (error) throw new OrganizationAccessError("unverified", "Unable to verify organization membership", error);
  const contexts = (data ?? []).map((row) => {
    const organization = Array.isArray(row.organizations) ? row.organizations[0] : row.organizations;
    if (!organization || organization.id !== row.organization_id || !["owner", "admin", "member", "viewer"].includes(row.role)) throw new Error("Invalid organization membership");
    return { userId, organizationId: row.organization_id, name: organization.name, role: row.role as MobileOrganizationRole, logoPath: organization.logo_path as string | null };
  });
  // Private bucket: members read their own organization's logo via signed URLs.
  const logoPaths = contexts.map((context) => context.logoPath).filter((path): path is string => Boolean(path));
  const signedByPath = new Map<string, string>();
  if (logoPaths.length) {
    const { data: signed } = await supabase.storage.from("organization-logos").createSignedUrls(logoPaths, 3600);
    for (const item of signed ?? []) if (item.path && item.signedUrl) signedByPath.set(item.path, item.signedUrl);
  }
  return contexts.map(({ logoPath, ...context }) => ({ ...context, logoUrl: logoPath ? signedByPath.get(logoPath) ?? null : null }));
}

export async function validateOrganizationContext(context: OrganizationContext, permission: MobilePermission = "read") {
  if (!context?.userId || !context.organizationId) throw new Error("Active organization required");
  const memberships = await loadMobileOrganizations(context.userId);
  const active = memberships.find((membership) => membership.organizationId === context.organizationId);
  if (!active) throw new OrganizationAccessError("revoked", "Organization access denied");
  if (!hasMobilePermission(active.role, permission)) throw new OrganizationAccessError("permission", "Organization access denied");
  return active;
}

export async function requireOrganizationRecord(context: OrganizationContext, table: string, id: string, userOwned = false) {
  if (!supabase) throw new Error("Supabase is not configured.");
  let query = supabase.from(table).select("id").eq("id", id).eq("organization_id", context.organizationId);
  if (userOwned) query = query.eq("user_id", context.userId);
  const { data, error } = await query.single();
  if (error) throw error;
  if (!data) throw new Error("Record does not belong to the active organization");
}
