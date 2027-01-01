import { supabase } from "../config/supabase";
import type { OrganizationContext } from "../organizations/context";
import type { MobileOrganizationRole } from "../permissions/organization";
import { validateOrganizationContext } from "./organizations";
import {
  ORGANIZATION_LOGO_BUCKET, isValidInviteEmail, logoErrorMessage, organizationLogoPath,
  organizationLogoSiblingPaths, validateOrganizationLogoFile, type ManagedMemberRole,
} from "../features/administration/ownerAdminCore";

// Mobile owner administration. Every operation revalidates the caller's
// membership and role from the database first (manage_organization = owner
// only), so a stale or forged local role can neither read nor mutate.
// Member mutations go through the same organization-admin Edge Function as
// the web (lib/organizations/administration.ts); the service role never
// reaches the device. Settings/logo writes rely on the existing RLS:
// organization_profiles insert/update is owner-only and the private
// organization-logos bucket allows member reads and owner writes only.

export type MobileOrganizationMember = {
  organization_id: string; user_id: string; role: MobileOrganizationRole;
  status: "active" | "invited" | "suspended"; created_at: string; updated_at: string;
};
export type MobileOrganizationInvitation = {
  id: string; email: string; target_user_id: string | null; role: ManagedMemberRole;
  status: "pending" | "accepted" | "expired" | "revoked";
  expires_at: string; created_at: string; updated_at: string;
};
export type MobileOrganizationSettings = {
  organizationId: string; organizationName: string; organizationSlug: string;
  legalName: string; countryCode: string; region: string; city: string;
  addressLine: string; phone: string; contactEmail: string; taxNumber: string;
  logoPath: string | null; logoUrl: string | null;
};

async function assertOwner(context: OrganizationContext): Promise<OrganizationContext> {
  const active = await validateOrganizationContext(context, "manage_organization");
  if (active.role !== "owner") throw new Error("هذه الشاشة مقصورة على مالك المؤسسة.");
  return active;
}

async function invokeAdministration<T>(body: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data, error } = await supabase.functions.invoke("organization-admin", { body });
  if (error) throw error;
  if (data?.error) throw new Error(String(data.error));
  return data as T;
}

export async function loadOwnerMembers(context: OrganizationContext) {
  const active = await assertOwner(context);
  return invokeAdministration<{ invitations: MobileOrganizationInvitation[]; members: MobileOrganizationMember[] }>(
    { action: "list", organizationId: active.organizationId },
  );
}

export async function inviteOwnerMember(context: OrganizationContext, email: string, role: ManagedMemberRole) {
  const active = await assertOwner(context);
  if (!isValidInviteEmail(email)) throw new Error("أدخل بريداً إلكترونياً صحيحاً.");
  return invokeAdministration<{ invitation: MobileOrganizationInvitation; delivery: "existing_user" | "email_sent" }>(
    { action: "invite", organizationId: active.organizationId, email: email.trim().toLowerCase(), role },
  );
}

export async function changeOwnerMemberRole(context: OrganizationContext, userId: string, role: ManagedMemberRole) {
  const active = await assertOwner(context);
  if (userId === active.userId) throw new Error("لا يمكنك تغيير دورك بنفسك.");
  await invokeAdministration({ action: "change_role", organizationId: active.organizationId, userId, role });
}

export async function deactivateOwnerMember(context: OrganizationContext, userId: string) {
  const active = await assertOwner(context);
  if (userId === active.userId) throw new Error("لا يمكنك تعطيل عضويتك بنفسك.");
  await invokeAdministration({ action: "deactivate", organizationId: active.organizationId, userId });
}

export async function removeOwnerMember(context: OrganizationContext, userId: string) {
  const active = await assertOwner(context);
  if (userId === active.userId) throw new Error("لا يمكنك إزالة عضويتك بنفسك.");
  await invokeAdministration({ action: "remove", organizationId: active.organizationId, userId });
}

export async function revokeOwnerInvitation(context: OrganizationContext, invitationId: string) {
  const active = await assertOwner(context);
  await invokeAdministration({ action: "revoke", organizationId: active.organizationId, invitationId });
}

export async function loadOwnerOrganizationSettings(context: OrganizationContext): Promise<MobileOrganizationSettings> {
  const active = await assertOwner(context);
  if (!supabase) throw new Error("Supabase is not configured.");
  const { data: organization, error } = await supabase.from("organizations")
    .select("id,name,slug,logo_path").eq("id", active.organizationId).single();
  if (error) throw error;
  const { data: profile, error: profileError } = await supabase.from("organization_profiles")
    .select("legal_name,country_code,region,city,address_line,phone,contact_email,tax_number")
    .eq("organization_id", active.organizationId).maybeSingle();
  if (profileError) throw profileError;
  let logoUrl: string | null = null;
  if (organization.logo_path) {
    const { data: signed } = await supabase.storage.from(ORGANIZATION_LOGO_BUCKET)
      .createSignedUrl(organization.logo_path, 3600);
    logoUrl = signed?.signedUrl ?? null;
  }
  return {
    organizationId: organization.id,
    organizationName: organization.name,
    organizationSlug: organization.slug,
    legalName: profile?.legal_name ?? "",
    countryCode: profile?.country_code ?? "SA",
    region: profile?.region ?? "",
    city: profile?.city ?? "",
    addressLine: profile?.address_line ?? "",
    phone: profile?.phone ?? "",
    contactEmail: profile?.contact_email ?? "",
    taxNumber: profile?.tax_number ?? "",
    logoPath: organization.logo_path,
    logoUrl,
  };
}

export async function saveOwnerOrganizationSettings(
  context: OrganizationContext,
  input: Omit<MobileOrganizationSettings, "organizationId" | "organizationName" | "organizationSlug" | "logoPath" | "logoUrl">,
) {
  const active = await assertOwner(context);
  if (!supabase) throw new Error("Supabase is not configured.");
  const countryCode = input.countryCode.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(countryCode)) throw new Error("رمز الدولة حرفان، مثال SA.");
  // Upsert (not web's update-only): organization_profiles RLS allows owner
  // insert and update, so an organization without a profile row still saves.
  const { error } = await supabase.from("organization_profiles").upsert({
    organization_id: active.organizationId,
    legal_name: input.legalName.trim() || null,
    country_code: countryCode,
    region: input.region.trim() || null,
    city: input.city.trim() || null,
    address_line: input.addressLine.trim() || null,
    phone: input.phone.trim() || null,
    contact_email: input.contactEmail.trim().toLowerCase() || null,
    tax_number: input.taxNumber.trim() || null,
    updated_at: new Date().toISOString(),
  }, { onConflict: "organization_id" });
  if (error) throw error;
}

export async function uploadOwnerOrganizationLogo(
  context: OrganizationContext,
  asset: { uri: string; mimeType?: string | null; fileSize?: number | null },
): Promise<{ path: string; url: string | null }> {
  const active = await assertOwner(context);
  if (!supabase) throw new Error("Supabase is not configured.");
  const type = asset.mimeType ?? "";
  const invalid = validateOrganizationLogoFile({ type, size: asset.fileSize ?? 0 });
  if (invalid) throw new Error(logoErrorMessage(invalid));
  const path = organizationLogoPath(active.organizationId, type);
  if (!path) throw new Error(logoErrorMessage("LOGO_TYPE_UNSUPPORTED"));
  const body = await (await fetch(asset.uri)).arrayBuffer();
  if (body.byteLength !== (asset.fileSize ?? body.byteLength)) {
    const recheck = validateOrganizationLogoFile({ type, size: body.byteLength });
    if (recheck) throw new Error(logoErrorMessage(recheck));
  }
  const { error: uploadError } = await supabase.storage.from(ORGANIZATION_LOGO_BUCKET)
    .upload(path, body, { upsert: true, contentType: type, cacheControl: "3600" });
  if (uploadError) throw uploadError;
  const { error: updateError } = await supabase.from("organizations")
    .update({ logo_path: path }).eq("id", active.organizationId);
  if (updateError) throw updateError;
  // Remove a previous logo stored under a different extension (best effort).
  await supabase.storage.from(ORGANIZATION_LOGO_BUCKET)
    .remove(organizationLogoSiblingPaths(active.organizationId, path));
  const { data: signed } = await supabase.storage.from(ORGANIZATION_LOGO_BUCKET)
    .createSignedUrl(path, 3600);
  return { path, url: signed?.signedUrl ?? null };
}

export async function deleteOwnerOrganizationLogo(context: OrganizationContext, logoPath: string | null) {
  const active = await assertOwner(context);
  if (!supabase) throw new Error("Supabase is not configured.");
  const { error } = await supabase.from("organizations")
    .update({ logo_path: null }).eq("id", active.organizationId);
  if (error) throw error;
  const paths = logoPath
    ? [logoPath, ...organizationLogoSiblingPaths(active.organizationId, logoPath)]
    : organizationLogoSiblingPaths(active.organizationId, "");
  await supabase.storage.from(ORGANIZATION_LOGO_BUCKET).remove(paths);
}
