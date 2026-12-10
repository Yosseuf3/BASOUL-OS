"use client";

import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

export const ORGANIZATION_HEADER = "x-basoul-organization-id";

export type OrganizationOption = {
  id: string;
  name: string;
  slug: string;
  role: "owner" | "admin" | "member" | "viewer";
};

let client: SupabaseClient | null = null;

export type BrowserAuthConfig = { url: string; publishableKey: string };

export function getBrowserAuthClient(config: BrowserAuthConfig) {
  if (client) return client;
  if (!config.url || !config.publishableKey) return null;
  client = createClient(config.url, config.publishableKey, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  return client;
}

export async function loadOrganizations(auth: SupabaseClient, session: Session): Promise<OrganizationOption[]> {
  const { data: membershipRows, error } = await auth
    .from("organization_memberships")
    .select("organization_id,role,status")
    .eq("user_id", session.user.id)
    .eq("status", "active");
  if (error) throw error;
  const memberships = (membershipRows ?? []).filter((row) => ["owner", "admin", "member", "viewer"].includes(String(row.role).toLowerCase()));
  const ids = memberships.map((row) => String(row.organization_id));
  if (!ids.length) return [];
  const { data: organizations, error: organizationError } = await auth.from("organizations").select("id,name,slug").in("id", ids);
  if (organizationError) throw organizationError;
  const names = new Map((organizations ?? []).map((organization) => [String(organization.id), organization]));
  return memberships.flatMap((membership) => {
    const organization = names.get(String(membership.organization_id));
    if (!organization) return [];
    return [{ id: String(organization.id), name: String(organization.name), slug: String(organization.slug ?? ""), role: String(membership.role).toLowerCase() as OrganizationOption["role"] }];
  });
}

export function authorizedHeaders(session: Session, organizationId: string): Record<string, string> {
  return { Authorization: `Bearer ${session.access_token}`, [ORGANIZATION_HEADER]: organizationId };
}
