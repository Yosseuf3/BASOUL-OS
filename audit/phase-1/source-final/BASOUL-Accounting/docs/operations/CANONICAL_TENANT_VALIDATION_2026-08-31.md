# BASOUL Accounting — Canonical Tenant Validation

Date: 2026-08-31  
Environment: **Non-Production only**  
Supabase project: `BASOUL Accounting v1.8 Validation` (`drzsfeqtftvjbaruikcm`)  
Status: **Compatibility adapter validated; Production cutover not authorized**

Copyright © 2026 ELSHENAWY RADWAN

## Scope executed

The validation environment received migration `20260831151239_canonical_tenant_shadow_adapter_v181`.

The migration:

- adds `public.organization_memberships` using canonical auth-user IDs;
- constrains role to `owner | admin | member | viewer`;
- enables RLS and exposes only each authenticated user's own membership rows;
- backfills only active legacy memberships whose role can be mapped deterministically to `owner` or `admin`;
- does **not** guess how the legacy Accounting `accountant` role maps to the canonical role contract;
- changes the existing authorization helper internals (`is_org_member`, `has_org_role`, `can_admin_org`, `can_account_org`) to consult canonical memberships while keeping their public signatures stable;
- retains `app_users`, `organization_users`, roles and user-role assignments for compatibility and rollback.

No Production project, Production Auth, Production RLS, domain identifier, accounting-domain identifier, financial transaction or ZATCA record was changed.

## Preflight / postflight evidence

| Measure | Before | After |
| --- | ---: | ---: |
| organizations | 2 | 2 |
| app_users | 7 | 7 |
| legacy organization_users | 6 | 6 |
| accounts | 9 | 9 |
| audit_logs | 37 | 37 |
| sales_invoices | 0 | 0 |
| purchase_invoices | 1 | 1 |
| public RLS policies | 142 | 143 |
| canonical memberships | 0 | 5 |
| canonical membership orphan users | — | 0 |
| canonical membership orphan organizations | — | 0 |

The five active legacy memberships with deterministic owner/admin role evidence produced five active canonical memberships. Inactive membership rows were not promoted into active canonical authority.

## Bidirectional isolation validation

Two independent validation tenants were tested by setting an authenticated user context and evaluating the existing public authorization wrappers.

Tenant A user against Tenant A:

- `is_org_member` = true
- `can_admin_org` = true
- `can_account_org` = true

Tenant A user against Tenant B:

- `is_org_member` = false
- `can_admin_org` = false

The reciprocal Tenant B → Tenant A test produced the same denial pattern. Result: **PASS — bidirectional tenant isolation at the authorization-helper boundary**.

No personal identifiers are recorded in this validation report.

## Security review

Supabase Security Advisor did not report a new issue attributable to the canonical membership table or private adapter functions.

Pre-existing validation warnings remain for several authenticated `SECURITY DEFINER` accounting RPCs and for disabled leaked-password protection. They are tracked as separate hardening concerns and are not evidence against the tenant-adapter result.

Current Supabase guidance also requires explicit Data API grants for new tables where automatic exposure is disabled; the migration therefore grants only `SELECT` on `organization_memberships` to `authenticated`, with RLS enabled. No client INSERT/UPDATE/DELETE grant is introduced.

## Role policy used for validation

Fail-closed validation rule:

- `owner` → administration + accounting
- `admin` → administration + accounting
- `member` → membership only; no Accounting write capability yet
- `viewer` → membership/read-only boundary only
- legacy `accountant` → **not automatically mapped**

This is deliberately conservative. The product owner must explicitly decide whether `accountant` becomes a canonical role, an Accounting capability attached to `member`, or another governed capability model before Production migration.

## Rollback evidence

The initial cutover is reversible because legacy authority tables and identifiers were not deleted or rewritten. To roll the validation environment back:

1. Restore the previous definitions of `private.is_org_member`, `private.has_org_role`, `private.can_admin_org` and `private.can_account_org` from the repository migrations that created the legacy authorization layer.
2. Re-run the bidirectional legacy authorization checks.
3. Revoke authenticated access to `organization_memberships`.
4. Drop `organization_memberships` only after confirming no application path consumes it.

A Production rollback must be generated from the exact Production preflight definitions rather than copied from validation.

## Remaining Production blockers

The non-Production compatibility adapter is **PASS**, but Production remains blocked by:

1. manual mapping decisions for unresolved Production organizations/users documented in `ACCOUNTING_CANONICAL_TENANT_MIGRATION.md`;
2. explicit product decision for the legacy `accountant` capability;
3. Production preflight snapshot and exact rollback script;
4. application-level migration away from implicit first-membership selection to explicit canonical `organization_id` context;
5. authenticated live application regression against a non-Production deployment using this validation project;
6. separate explicit approval before any Production Supabase/Auth/RLS mutation.

## Decision

**Validation compatibility-adapter gate: PASS.**  
**Production tenant cutover: NOT STARTED / NOT AUTHORIZED.**
