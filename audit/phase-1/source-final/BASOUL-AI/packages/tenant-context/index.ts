export const CANONICAL_ORGANIZATION_HEADER = "x-basoul-organization-id";

export type CanonicalRole = "owner" | "admin" | "member" | "viewer";
export type CanonicalIdentity = { authUserId: string };
export type CanonicalMembership = {
  userId: string;
  organizationId: string;
  role: CanonicalRole;
  active: boolean;
};
export type CanonicalTenantContext = CanonicalIdentity & {
  organizationId: string;
  role: CanonicalRole;
};
export function isCanonicalResourceScope(resource: { organizationId: string; userId: string }, context: CanonicalTenantContext): boolean {
  return resource.organizationId === context.organizationId && resource.userId === context.authUserId;
}

export interface CanonicalTenantAuthority {
  authenticate(accessToken: string): Promise<CanonicalIdentity | null>;
  findMembership(userId: string, organizationId: string): Promise<CanonicalMembership | null>;
  organizationExists(organizationId: string): Promise<boolean>;
}

export class TenantContextError extends Error {
  readonly code: string;
  readonly status: number;
  constructor(code: string, status: number) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function requireCanonicalTenantContext(
  input: { authorization?: string | null; organizationId?: string | null; assertedAuthUserId?: string | null },
  authority: CanonicalTenantAuthority,
): Promise<CanonicalTenantContext> {
  const token = input.authorization?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim();
  if (!token) throw new TenantContextError("authentication_required", 401);
  if (!input.organizationId || !uuid.test(input.organizationId)) throw new TenantContextError("canonical_organization_required", 400);

  const identity = await authority.authenticate(token);
  if (!identity) throw new TenantContextError("invalid_authentication", 401);
  if (input.assertedAuthUserId && input.assertedAuthUserId !== identity.authUserId) throw new TenantContextError("user_context_mismatch", 403);

  const membership = await authority.findMembership(identity.authUserId, input.organizationId);
  if (!membership || !membership.active) throw new TenantContextError("active_membership_required", 403);
  if (membership.userId !== identity.authUserId || membership.organizationId !== input.organizationId) throw new TenantContextError("organization_context_mismatch", 403);
  if (!await authority.organizationExists(input.organizationId)) throw new TenantContextError("organization_not_found", 403);

  return { ...identity, organizationId: input.organizationId, role: membership.role };
}
