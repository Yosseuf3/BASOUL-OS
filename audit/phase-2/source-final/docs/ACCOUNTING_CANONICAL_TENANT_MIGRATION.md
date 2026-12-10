# BASOUL Accounting canonical tenant migration

Status: design only; no Production mutation authorized  
Audit date: 2026-08-24  
Accounting Production project: `qwvipqxjrfgdpaoumkns`  
Canonical BASOUL Production project: `okghyypmkymxvtsuvdvb`

## Decision

Migration category: **C — MANUAL IDENTITY/ORGANIZATION MAPPING REQUIRED**.

The current Accounting tenant authority is:

```text
auth.users
  -> app_users(auth_user_id)
  -> organization_users(user_id, organization_id, is_active)
  -> organizations
  -> user_roles -> roles
```

The canonical BASOUL authority is:

```text
auth.users
  -> organization_memberships(user_id, organization_id, role, status)
  -> organizations
```

Accounting must consume the canonical chain. It must not maintain a second identity, membership, role, or tenant-lifecycle authority. Accounting retains ownership of accounting-domain data and company legal/accounting attributes.

## Production evidence

All Production queries used for this audit were read-only `SELECT` statements. No personal data is recorded here.

| Measure | Accounting | Canonical BASOUL |
| --- | ---: | ---: |
| Auth users | 3 | 4 |
| Organizations | 3 | 2 |
| Memberships | 3 | 2 |
| Active owners | 3 | 2 |
| Orphan users | 0 | n/a |
| Orphan organizations | 0 | n/a |
| Orphan memberships | 0 | n/a |
| Duplicate memberships | 0 | n/a |
| Duplicate Accounting organization identities | 0 | n/a |

Identity comparison used normalized SHA-256 fingerprints inside each database. One Accounting auth identity matches one canonical auth identity. Two Accounting auth identities have no canonical match. Of the two canonical membership users, one matches Accounting and one does not. Three canonical auth users are absent from Accounting at the auth-identity level; only one of those three is an active canonical organization member.

## Organization mapping

Only IDs needed for the migration decision are retained.

| Legacy Accounting organization_id | Canonical organization_id | Evidence | Status |
| --- | --- | --- | --- |
| `a31e132b-c151-4b84-bbba-305e77fe6981` | `6f74f70f-a67a-423f-a345-1b0a81453167` | normalized organization-name fingerprint and member-email fingerprint both match | PROVABLE |
| `3c2b161a-a2a1-4a87-8c0a-afb61a8b2a18` | unresolved | no canonical organization or member fingerprint match | MANUAL DECISION REQUIRED |
| `f2ab3750-4a00-4f62-a477-a1607acdbd2a` | unresolved | no canonical organization or member fingerprint match | MANUAL DECISION REQUIRED |

No ID is guessed. Production migration must not start until the system owner explicitly decides whether each unresolved Accounting organization should map to an existing canonical organization, create a new canonical organization, or be retired as disposable test data after separate proof.

## Object classification

| Current object | Classification | Target role |
| --- | --- | --- |
| `auth.users` in Accounting project | MIGRATE | Authentication must use canonical BASOUL identity/session. Keep only during compatibility window. |
| `app_users` | DEPRECATE | Legacy identity bridge only; never canonical after cutover. |
| `organization_users` | DEPRECATE | Legacy membership compatibility only. |
| `organizations` | MIGRATE | Canonical identity/lifecycle moves to BASOUL OS; legal, tax, currency, ZATCA and invoice presentation fields remain an Accounting company profile keyed by canonical `organization_id`. |
| `roles`, `user_roles` | DEPRECATE | Canonical role comes from `organization_memberships.role`; Accounting-specific capability mapping may translate canonical roles without becoming an authority. |
| `organization_invitations`, `accept_organization_invitation` | DEPRECATE | Invitations and membership lifecycle belong to BASOUL OS. |
| `private.handle_new_auth_user`, `private.current_app_user_id` | DEPRECATE | No Accounting-local user creation or user-ID bridge after cutover. |
| `private.is_org_member`, `private.has_org_role`, `private.can_admin_org`, `private.can_account_org` and public wrappers | MIGRATE | Reimplement against canonical active membership; retain wrapper signatures temporarily to reduce policy churn. |
| `create_organization_with_owner` (public/private) | DEPRECATE | Accounting onboarding must never create tenant identity, membership, or owner role. It may provision accounting defaults only for an already-authorized canonical organization. |
| All accounting tables with direct `organization_id` | ACCOUNTING_DOMAIN_SPECIFIC | Keep data and semantics; remap only the tenant foreign key after an approved mapping. |
| Child tables scoped through a parent (`*_lines`, allocations, fiscal periods) | ACCOUNTING_DOMAIN_SPECIFIC | Keep; validate parent organization and never rewrite accounting identifiers. |
| Twelve reporting views | KEEP_CANONICAL_COMPATIBLE | All are `security_invoker=true`; keep definitions while their base-table policies migrate. |
| `zatca_document_sequences` | ACCOUNTING_DOMAIN_SPECIFIC | Service-only direct access remains. Never renumber or recreate. |

## Current application paths requiring migration

- `lib/current-membership.ts` resolves `auth.users -> app_users -> organization_users` and selects the first active membership.
- Multiple server pages query `organization_users` with `.limit(1)` without an explicit requested organization.
- `components/app-shell.tsx`, team pages, invitation route, onboarding and team acceptance depend on legacy users/memberships/roles.
- `components/onboarding-form.tsx` invokes `create_organization_with_owner`, which creates organization, branch, membership, roles, fiscal periods, accounts and settings.
- Accounting write components receive `organizationId` from the legacy resolver and depend on RLS for final enforcement.

The audit also found an existing identifier-domain defect that must not be carried into the canonical adapter: `organization_users.user_id` and `user_roles.user_id` contain Accounting `app_users.id` values, while the Production invitation policies compare those columns directly with `auth.uid()`, and `accept_organization_invitation` inserts `auth.uid()` into `organization_users.user_id`. Accounting app-user IDs are not auth-user IDs in current Production. The canonical migration must remove this ambiguity and use canonical auth user IDs consistently; it must not patch it by making the two UUID domains interchangeable.

Target application behavior:

1. Authenticate against canonical BASOUL Auth.
2. Require an explicit requested canonical `organization_id` on security-sensitive Accounting routes and mutations.
3. Resolve exactly one `organization_memberships` row with `user_id = auth.uid()`, matching `organization_id`, and `status = 'active'`.
4. Derive role only from that row. Never select the first visible organization.
5. Map canonical roles to Accounting capabilities: owner/admin may administer; owner/admin/member may receive an Accounting capability only through an explicit matrix; viewer remains read-only. The existing `accountant` behavior requires an explicit product decision because `accountant` is not part of the canonical four-role contract.
6. Fail closed for missing user, missing organization context, inactive/missing membership, organization mismatch, or unsupported role.

## Tenant-scoped Production rows

Non-zero Accounting-domain/foundation rows that embed or inherit tenant context:

| Table | Total rows | Per-organization distribution |
| --- | ---: | --- |
| `accounting_settings` | 3 | 1 / 1 / 1 |
| `accounts` | 27 | 9 / 9 / 9 |
| `audit_logs` | 27 | 9 / 9 / 9 |
| `branches` | 3 | 1 / 1 / 1 |
| `fiscal_years` | 3 | 1 / 1 / 1 |
| `fiscal_periods` (indirect via fiscal year) | 36 | 12 / 12 / 12 |
| `contacts` | 1 | only the provably mapped organization |
| `journal_number_sequences` | 1 | only the provably mapped organization |
| `tax_codes` | 1 | only the provably mapped organization |

Total Accounting-domain/foundation rows requiring preservation or tenant remap: **102**.

Current rows are zero for sales invoices and lines, purchase invoices and lines, credit/debit notes and lines, payments and allocations, journal entries and lines, inventory movements, sales orders, sales quotes, bank statements, opening-balance batches, organization invitations, and ZATCA sequence rows. No generic `expenses` table exists; expense semantics are represented through accounts, purchases and journal entries.

Legacy authority rows also requiring controlled compatibility treatment: 3 organizations, 3 app users, 3 memberships, 12 roles and 3 user-role assignments.

## RLS migration design

Production currently has 135 public policies. Dependency counts are: `is_org_member` 41, `can_account_org` 63, `can_admin_org` 25, direct `user_roles` 3, and direct `auth.uid()` 4. The private helpers are `SECURITY DEFINER` with fixed search paths; public functions are invoker wrappers.

Initial cutover should preserve the existing public helper signatures and replace their internals with canonical checks. This makes policy migration reviewable and reversible while direct legacy-policy references are replaced explicitly.

Required canonical predicate:

```sql
exists (
  select 1
  from public.organization_memberships m
  where m.user_id = (select auth.uid())
    and m.organization_id = requested_or_row_organization_id
    and m.status = 'active'
)
```

Role checks must read `m.role`. Every UPDATE policy needs both `USING` and `WITH CHECK`; child rows must authorize through their parent; membership lookup columns require indexes. No authorization may use user-editable metadata or a stale JWT role claim.

## Deterministic migration sequence

1. **Preflight snapshot:** capture schema fingerprint, migration list, exact counts, organization mappings, policy/function definitions, constraints/indexes and table checksums where practical. Freeze onboarding/invitations for the cutover window.
2. **Compatibility adapter:** introduce a read-only canonical membership adapter and shadow-compare it with legacy authorization. Do not change effective access yet.
3. **Resolve mapping:** obtain owner approval for the two unresolved organizations and two unmatched users. Provision canonical organizations/memberships only in a separately approved run.
4. **Backfill references:** add canonical reference columns or mapping table in a reversible migration; backfill in a transaction; do not overwrite legacy IDs initially.
5. **Verify zero orphans:** assert every Accounting domain row resolves to exactly one canonical organization and every authorized user resolves to one active membership.
6. **Application resolver:** require explicit organization context and consume canonical memberships. Remove all implicit `.limit(1)` tenant selection.
7. **RLS cutover:** point helpers and direct policies to canonical active memberships; preserve owner/admin/member/viewer boundaries and Accounting capability translation.
8. **Live A/B tests:** use two independent canonical tenants for bidirectional read/write denial.
9. **Accounting regression:** test customer/supplier, invoice lifecycle, expenses/purchases, payments, posting, printing, profile and ZATCA-safe paths. Compare all protected counts and identifiers.
10. **Compatibility period:** retain legacy tables and IDs read-only for at least one monitored release. Deprecate only after reconciliation; do not drop them in the initial cutover.

## Accounting invariants

Tenant migration must not change invoice or document numbers; customer/supplier relationships; monetary values; postings; debit/credit balance; VAT/tax records; ZATCA UUIDs, hashes, status or sequences; returns; credit/debit notes; audit history; company legal data; printed data; QR/barcode payloads; timestamps; or source-document links.

Current transaction volume makes the content-remap risk low, but the identity, RLS and onboarding blast radius remains high. Overall accounting-semantics risk is **MEDIUM**. ZATCA data-remap risk is **LOW** today because no ZATCA sequence, invoice, note or posting rows exist, but its invariants remain mandatory.

## Production approval blockers

- Owner mapping decision for the two unresolved organizations and users.
- Canonical role decision for the Accounting `accountant` capability.
- Approved cross-project Auth/session integration architecture.
- Tested migration and rollback scripts on a non-Production clone with representative data.
- Green automated and live A/B validation matrix.
