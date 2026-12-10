import { supabase } from "@/lib/supabase";

export type CanonicalMembership = {
  organizationId: string;
  organizationName: string;
  appUserId: string;
  defaultBranchId: string | null;
  roleCodes: string[];
};

type RoleRow = {
  organization_id: string;
  roles: { code?: string | null } | { code?: string | null }[] | null;
};

type OrganizationRow = {
  id: string;
  display_name: string | null;
  legal_name: string | null;
};

export function membershipLabel(membership: CanonicalMembership) {
  return membership.organizationName || "المنشأة";
}

export async function listActiveMemberships(authUserId: string) {
  const { data: appUser, error: appUserError } = await supabase
    .from("app_users")
    .select("id")
    .eq("auth_user_id", authUserId)
    .eq("is_active", true)
    .maybeSingle();

  if (appUserError) throw appUserError;
  if (!appUser?.id) return [];

  const [{ data: memberships, error: membershipError }, { data: roleRows, error: roleError }] = await Promise.all([
    supabase
      .from("organization_users")
      .select("organization_id,user_id,default_branch_id,is_active")
      .eq("user_id", appUser.id)
      .eq("is_active", true),
    supabase
      .from("user_roles")
      .select("organization_id,roles(code)")
      .eq("user_id", appUser.id),
  ]);

  if (membershipError) throw membershipError;
  if (roleError) throw roleError;

  const organizationIds = (memberships ?? []).map((membership) => String(membership.organization_id));
  let organizations: OrganizationRow[] = [];
  if (organizationIds.length) {
    const { data, error } = await supabase
      .from("organizations")
      .select("id,display_name,legal_name")
      .in("id", organizationIds);
    if (error) throw error;
    organizations = (data ?? []) as OrganizationRow[];
  }

  const organizationsById = new Map(organizations.map((organization) => [String(organization.id), organization]));
  const rolesByOrganization = new Map<string, string[]>();
  for (const row of (roleRows ?? []) as RoleRow[]) {
    const roles = Array.isArray(row.roles) ? row.roles : row.roles ? [row.roles] : [];
    rolesByOrganization.set(
      row.organization_id,
      roles.map((role) => role.code).filter((code): code is string => Boolean(code)),
    );
  }

  return (memberships ?? []).map((membership) => {
    const organizationId = String(membership.organization_id);
    const organization = organizationsById.get(organizationId);
    return {
      organizationId,
      organizationName: organization?.display_name?.trim() || organization?.legal_name?.trim() || "المنشأة",
      appUserId: String(appUser.id),
      defaultBranchId: membership.default_branch_id ? String(membership.default_branch_id) : null,
      roleCodes: rolesByOrganization.get(organizationId) ?? [],
    };
  }) satisfies CanonicalMembership[];
}
