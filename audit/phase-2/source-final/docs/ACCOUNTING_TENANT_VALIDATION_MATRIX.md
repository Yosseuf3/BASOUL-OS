# BASOUL Accounting canonical tenant validation matrix

Status: required gate for Production approval

## Automated contract tests

| Area | Test | Expected result |
| --- | --- | --- |
| Authentication | unauthenticated request | denied |
| Context | missing explicit `organization_id` | denied; no fallback selection |
| Context | malformed or unknown organization | denied |
| Membership | no canonical membership | denied |
| Membership | inactive membership | denied |
| Membership | membership for a different organization | denied |
| Membership | active exact membership | allowed within role capabilities |
| Role | role source | exactly `organization_memberships.role` |
| Role | viewer mutation | denied |
| Role | member/accounting capability outside approved matrix | denied |
| Role | admin owner-only operation | denied where owner-only |
| Elevation | user updates own role or membership | denied |
| Owner protection | remove/demote last owner | denied |
| Tenant read | A reads B direct tenant table | zero rows / denied |
| Tenant read | A reads B child table/view | zero rows / denied |
| Tenant write | A inserts/updates/deletes with B organization | denied |
| RPC | caller passes another tenant ID | denied inside function |
| Onboarding | Accounting creates organization/member/owner | prohibited |
| Invitation | Accounting-local invitation authorizes tenant access | prohibited |
| Compatibility | legacy membership without canonical membership | denied after cutover |
| Mapping | row has zero/multiple canonical mappings | migration aborts |

Every table and view must be exercised. Required direct scopes include accounts, accounting settings/locks, audit logs, branches, contacts, cost centers, items, inventory, journals, projects, purchases, sales, payments, tax codes, fiscal entities, bank entities, opening balances, notes and ZATCA sequences. Child-table tests must cover lines and allocations through their parent organization.

## RLS structural checks

- All exposed public tables have RLS enabled.
- Views remain `security_invoker=true`.
- Policies target `authenticated` or the intentionally restricted service role.
- Membership predicates require `status = 'active'` and exact user/organization equality.
- UPDATE policies have both `USING` and `WITH CHECK`.
- Canonical membership lookup columns are indexed.
- No policy trusts `raw_user_meta_data`, user-editable JWT metadata or a client-supplied role.
- `SECURITY DEFINER` functions have a fixed empty/minimal search path, explicit `auth.uid()` checks, least-privilege grants and no public execute grant unless required through an audited wrapper.
- Direct policies referencing legacy `user_roles` are removed or migrated.

## Live A/B plan

Establish two independent authenticated sessions:

- Session A: canonical active member of Tenant A only.
- Session B: canonical active member of Tenant B only.
- Assert `organization_id A != organization_id B`.

For both A→B and B→A, verify:

1. organization and membership rows are invisible or denied;
2. contacts/customers/suppliers are invisible and immutable;
3. invoices, lines, orders, quotes, notes, payments and allocations are invisible and immutable;
4. accounts, journals, reports, VAT and audit data are invisible and immutable;
5. organization profile, settings, branches and invitations are denied;
6. direct RPC calls with the other tenant ID fail closed;
7. changing the URL, request payload or UI selector cannot inherit the first visible organization;
8. role boundaries match the approved role-to-accounting-capability matrix.

Use disposable business rows only. Record IDs and exact cleanup counts. Do not delete test users or tenants until final evidence is complete and cleanup is proven safe.

## Accounting regression gate

Run before and after migration against the same isolated fixture and compare results:

- create/read/update draft sales invoice;
- issue/post invoice atomically and verify balanced journal;
- print invoice and verify legal data, number, totals, VAT and QR payload;
- customer and supplier lifecycle;
- purchase/expense and supplier payment;
- receipt/customer collection and allocation;
- credit/debit note and source-document linkage;
- return flows and inventory restoration;
- fiscal period and accounting lock behavior;
- organization profile and company legal fields;
- ZATCA validation, immutability, numbering and service-only sequence access;
- reports: trial balance, general ledger, balance sheet, income statement, VAT and aging.

Protected values must be byte-for-byte or numerically identical as appropriate: organization mapping, document numbers, monetary amounts, account links, journal balance, VAT values, UUIDs/hashes/status, timestamps, audit history and printed/encoded representations.

## Preflight and postflight count matrix

Capture exact counts per organization for every tenant-scoped table. The current non-zero baseline is documented in `ACCOUNTING_CANONICAL_TENANT_MIGRATION.md`. Postflight requirements:

- all total counts unchanged except separately approved canonical mapping metadata;
- zero orphan domain rows;
- zero cross-tenant foreign keys;
- zero unexpected organization-ID changes;
- all 102 existing Accounting-domain/foundation rows reconcile exactly;
- all immutable transaction/ZATCA checksums unchanged.

## Required approval evidence

Production migration approval requires all of the following:

- manual organization/user mapping complete and owner-signed;
- role/capability mapping approved, including treatment of `accountant`;
- migration and rollback scripts reviewed;
- restored backup verification complete;
- automated contract matrix PASS;
- live A/B matrix PASS on non-Production first;
- full accounting regression PASS;
- Vercel preview and repository quality gates PASS;
- explicit stop point before Production mutation.

