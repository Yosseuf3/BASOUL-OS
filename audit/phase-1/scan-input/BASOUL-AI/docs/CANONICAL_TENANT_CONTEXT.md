# BASOUL canonical tenant context

BASOUL OS is the sole authority for authenticated identity, organizations, active memberships, roles, and tenant lifecycle. BASOUL AI performs read-only authority resolution against the canonical chain `auth.users -> organization_memberships -> organizations`.

Every AI API request, except the public health endpoint, must include a bearer token and an explicit `x-basoul-organization-id`. Resolution is exact and fail-closed: the runtime never selects the first visible organization, never falls back to an R1 organization, and never creates an organization or membership.

`r1_organizations` and `r1_organization_memberships` remain in historical migrations and Production for compatibility and future data remapping only. They are not valid inputs to authorization decisions. Their migrations must not be removed until a separately approved Production migration has completed.

R1 retains ownership of AI-domain records. Each user-private resource, including memory and sessions, is scoped by both the canonical organization identifier and authenticated user identifier. The canonical role returned by BASOUL OS is consumed as authority; R1 does not derive or elevate roles.

The runtime requires `BASOUL_CANONICAL_SUPABASE_URL` and `BASOUL_CANONICAL_SUPABASE_PUBLISHABLE_KEY`. Absence or failure of canonical authority returns a closed error and never enables a compatibility fallback.
