import { supabase } from "@/lib/supabase";
import { ORGANIZATION_LOGO_BUCKET, organizationLogoPath, organizationLogoSiblingPaths, validateOrganizationLogoFile } from "./logo";

export type OrganizationProfileSettings = {
  organizationId: string;
  organizationName: string;
  organizationSlug: string;
  legalName: string;
  countryCode: string;
  region: string;
  city: string;
  addressLine: string;
  phone: string;
  contactEmail: string;
  taxNumber: string;
  logoPath: string | null;
  logoUrl: string | null;
};

export async function loadOrganizationProfileSettings(): Promise<OrganizationProfileSettings | null> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const session = sessionData.session;
  if (!session) return null;

  const { data: memberships, error: membershipError } = await supabase
    .from("organization_memberships")
    .select("organization_id,role,organizations(id,name,slug,logo_path)")
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .limit(1);
  if (membershipError) throw membershipError;

  const membership = memberships?.[0] as unknown as {
    organization_id: string;
    role: string;
    organizations: { id: string; name: string; slug: string; logo_path: string | null } | { id: string; name: string; slug: string; logo_path: string | null }[] | null;
  } | undefined;
  if (!membership) return null;
  if (membership.role !== "owner") throw new Error("ORGANIZATION_OWNER_REQUIRED");

  const organization = Array.isArray(membership.organizations) ? membership.organizations[0] : membership.organizations;
  if (!organization) throw new Error("ORGANIZATION_NOT_FOUND");

  const { data: profile, error: profileError } = await supabase
    .from("organization_profiles")
    .select("legal_name,country_code,region,city,address_line,phone,contact_email,tax_number")
    .eq("organization_id", membership.organization_id)
    .maybeSingle();
  if (profileError) throw profileError;

  let logoUrl: string | null = null;
  if (organization.logo_path) {
    const { data: signed } = await supabase.storage
      .from(ORGANIZATION_LOGO_BUCKET)
      .createSignedUrl(organization.logo_path, 3600);
    logoUrl = signed?.signedUrl ?? null;
  }

  return {
    logoPath: organization.logo_path,
    logoUrl,
    organizationId: membership.organization_id,
    organizationName: organization.name,
    organizationSlug: organization.slug,
    legalName: profile?.legal_name ?? "",
    countryCode: profile?.country_code ?? "SA",
    region: profile?.region ?? "",
    city: profile?.city ?? "",
    addressLine: profile?.address_line ?? "",
    phone: profile?.phone ?? "",
    contactEmail: profile?.contact_email ?? session.user.email ?? "",
    taxNumber: profile?.tax_number ?? "",
  };
}

export async function updateOrganizationProfileSettings(input: Omit<OrganizationProfileSettings, "organizationName" | "organizationSlug" | "logoPath" | "logoUrl">) {
  const { error } = await supabase
    .from("organization_profiles")
    .update({
      legal_name: input.legalName.trim() || null,
      country_code: input.countryCode.trim().toUpperCase(),
      region: input.region.trim() || null,
      city: input.city.trim() || null,
      address_line: input.addressLine.trim() || null,
      phone: input.phone.trim() || null,
      contact_email: input.contactEmail.trim().toLowerCase() || null,
      tax_number: input.taxNumber.trim() || null,
      updated_at: new Date().toISOString(),
    })
    .eq("organization_id", input.organizationId);
  if (error) throw error;
}

export async function uploadOrganizationLogo(organizationId: string, file: File): Promise<{ path: string; url: string }> {
  const invalid = validateOrganizationLogoFile(file);
  if (invalid) throw new Error(invalid);
  const path = organizationLogoPath(organizationId, file.type);
  if (!path) throw new Error("LOGO_TYPE_UNSUPPORTED");
  const { error: uploadError } = await supabase.storage
    .from(ORGANIZATION_LOGO_BUCKET)
    .upload(path, file, { upsert: true, contentType: file.type, cacheControl: "3600" });
  if (uploadError) throw uploadError;
  const { error: updateError } = await supabase
    .from("organizations")
    .update({ logo_path: path })
    .eq("id", organizationId);
  if (updateError) throw updateError;
  // Remove a previous logo stored under a different extension (best effort).
  await supabase.storage.from(ORGANIZATION_LOGO_BUCKET)
    .remove(organizationLogoSiblingPaths(organizationId, path));
  const { data: signed } = await supabase.storage
    .from(ORGANIZATION_LOGO_BUCKET)
    .createSignedUrl(path, 3600);
  return { path, url: signed?.signedUrl ?? "" };
}

export async function deleteOrganizationLogo(organizationId: string, logoPath: string | null) {
  const { error: updateError } = await supabase
    .from("organizations")
    .update({ logo_path: null })
    .eq("id", organizationId);
  if (updateError) throw updateError;
  const paths = logoPath
    ? [logoPath, ...organizationLogoSiblingPaths(organizationId, logoPath)]
    : organizationLogoSiblingPaths(organizationId, "");
  await supabase.storage.from(ORGANIZATION_LOGO_BUCKET).remove(paths);
}
