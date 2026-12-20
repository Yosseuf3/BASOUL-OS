# Security

BASOUL OS uses an organization-based authorization model with deny-by-default
Row Level Security (RLS). It does **not** use a blanket
`auth.uid() = user_id` ownership policy for business data.

## Authorization model

- Access is scoped to an organization. A user reaches an organization's data
  only through an **active** row in `organization_memberships` for that
  organization; invited or suspended memberships grant nothing.
- Membership roles are `owner`, `admin`, `member`, and `viewer`.
- RLS policies evaluate permissions through
  `private.has_permission(organization_id, '<permission>')`, where the
  permissions are:
  - `read` — viewer and above
  - `create` / `update` — member and above
  - `delete` / `manage_members` — admin and above
  - `manage_organization` — owner only
- Business tables carry `organization_id`, have RLS enabled and forced, and
  are deny-by-default: no matching policy means no access. The `anon` role
  has no access to business tables.
- Where a row records its author, insert/update policies additionally require
  `user_id = auth.uid()`, so a member cannot write rows attributed to another
  user. This is an attribution check on top of the organization permission,
  not a substitute for it.
- Organization and membership changes go through `SECURITY DEFINER` RPCs that
  validate `auth.uid()` and the caller's role (including last-active-owner
  protection). Internal helpers live in the non-exposed `private` schema.
- Authorization must never rely on user-editable metadata.

The canonical definitions are the migrations under `supabase/migrations/`
(starting with `20260802204811_iam_foundation.sql` and
`20260802204818_iam_rls.sql`); later migrations refine individual tables and
storage buckets on the same model. New business tables must follow this
model: `organization_id`, RLS enabled and forced, command-specific
`private.has_permission(...)` policies, and no `anon` grants.

## Keys and reporting

- The browser/mobile clients may use the Supabase anon (publishable) key;
  they must never receive the service-role key.
- Report suspected cross-organization data exposure as a release blocker.
