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
