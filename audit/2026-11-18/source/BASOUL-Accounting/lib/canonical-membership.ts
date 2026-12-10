import { createClient } from "@/lib/supabase/server";

export type CanonicalAccountingRole = "owner" | "admin" | "member" | "viewer";

export type CanonicalMembership = {
  organization_id: string;
  user_id: string;
  role: CanonicalAccountingRole;
  status: "active";
};

export async function getCanonicalMembership(requestedOrganizationId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user || !requestedOrganizationId) {
    return { supabase, user: user ?? null, membership: null };
  }

  const { data: membership } = await supabase
    .from("organization_memberships")
    .select("organization_id,user_id,role,status")
    .eq("user_id", user.id)
    .eq("organization_id", requestedOrganizationId)
    .eq("status", "active")
    .maybeSingle();

  return {
    supabase,
    user,
    membership: (membership ?? null) as CanonicalMembership | null,
  };
}

export function canAdminAccounting(role: CanonicalAccountingRole | null | undefined) {
  return role === "owner" || role === "admin";
}

export function canWriteAccounting(role: CanonicalAccountingRole | null | undefined) {
  // Fail closed until the legacy `accountant` capability receives an explicit
  // canonical product decision. `member` is intentionally not granted writes.
  return role === "owner" || role === "admin";
}
