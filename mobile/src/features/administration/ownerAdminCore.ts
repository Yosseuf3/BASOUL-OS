import type { MobileOrganizationRole } from "../../permissions/organization";

// Pure owner-administration rules for mobile, mirroring the web contract:
// - lib/organizations/rbac.ts: organization.update is owner-only and
//   canInviteRole is owner-only (non-owner roles only).
// - lib/organizations/logo.ts: private bucket, png/jpg/webp, 2MB, path
//   <organization_id>/logo.<ext> (storage RLS: members read, owner writes).
// - supabase/functions/organization-admin: ManagedRole excludes "owner",
//   so ownership itself can never be assigned or transferred here.
export type ManagedMemberRole = "admin" | "member" | "viewer";
export const MANAGED_MEMBER_ROLES: ManagedMemberRole[] = ["admin", "member", "viewer"];

export const MEMBER_ROLE_LABELS: Record<MobileOrganizationRole, string> = {
  owner: "مالك", admin: "مسؤول", member: "عضو", viewer: "مشاهد",
};
export const MEMBER_STATUS_LABELS: Record<string, string> = {
  active: "نشط", invited: "تمت الدعوة", suspended: "موقوف",
  pending: "قيد الانتظار", accepted: "مقبولة", expired: "منتهية", revoked: "ملغاة",
};

// Strict owner guard for the mobile administration surfaces: a non-owner
// (including admin, who keeps manage_members on the web) neither sees the
// actionable cards nor reaches these screens from mobile.
export function canOpenOwnerAdministration(role: MobileOrganizationRole): boolean {
  return role === "owner";
}

// The owner may act on other non-owner members only: never on themselves
// (lockout) and never on another owner (ownership is not managed here).
export function canManageTargetMember(
  callerRole: MobileOrganizationRole,
  callerUserId: string,
  target: { user_id: string; role: MobileOrganizationRole },
): boolean {
  return callerRole === "owner" && target.user_id !== callerUserId && target.role !== "owner";
}

export function isValidInviteEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export const ORGANIZATION_LOGO_BUCKET = "organization-logos";
export const ORGANIZATION_LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const ORGANIZATION_LOGO_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};

export function organizationLogoPath(organizationId: string, mimeType: string): string | null {
  const extension = ORGANIZATION_LOGO_TYPES[mimeType];
  if (!extension || !/^[0-9a-f-]{36}$/i.test(organizationId)) return null;
  return `${organizationId}/logo.${extension}`;
}

export function validateOrganizationLogoFile(file: { type: string; size: number }): string | null {
  if (!ORGANIZATION_LOGO_TYPES[file.type]) return "LOGO_TYPE_UNSUPPORTED";
  if (file.size <= 0) return "LOGO_EMPTY";
  if (file.size > ORGANIZATION_LOGO_MAX_BYTES) return "LOGO_TOO_LARGE";
  return null;
}

export function organizationLogoSiblingPaths(organizationId: string, keepPath: string): string[] {
  return Object.values(ORGANIZATION_LOGO_TYPES)
    .map((extension) => `${organizationId}/logo.${extension}`)
    .filter((path) => path !== keepPath);
}

export function logoErrorMessage(code: string): string {
  if (code === "LOGO_TYPE_UNSUPPORTED") return "نوع الصورة غير مدعوم. اختر PNG أو JPG أو WebP.";
  if (code === "LOGO_TOO_LARGE") return "حجم اللوجو أكبر من 2 ميجابايت.";
  if (code === "LOGO_EMPTY") return "الملف المختار فارغ.";
  return "تعذر رفع اللوجو.";
}
