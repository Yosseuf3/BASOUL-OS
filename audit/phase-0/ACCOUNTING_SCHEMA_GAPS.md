# Accounting schema gap analysis

Verification commit: 28820e1703613783f918b64dc4ce9015637ab7e8. No SQL was invented, no migration file was created, and no local/production accounting migration was applied in Phase 0. Static source inventory includes SQL-qualified calls and literal client RPC names, distinguishes relation references from functions, and records renames. Overloads, dynamic SQL and migration ordering still require an approved executable baseline.

Found 79 CREATE FUNCTION source occurrences (not effective live functions), 12 referenced public definitions without a tracked main CREATE body, and 33 referenced relations without tracked CREATE TABLE baseline. No claim is made that these live objects are missing.

| Missing public definition | First current source reference | Historical candidates | Affected financial/security tests |
| --- | --- | --- | --- |
| public.has_org_role | docs/operations/CANONICAL_TENANT_ROLLBACK_2026-08-31.sql:55 | 3 | Legacy/public wrapper resolution and role escalation denial |
| public.can_admin_org | docs/operations/CANONICAL_TENANT_ROLLBACK_2026-08-31.sql:66 | 5 | Admin capability/tenant boundaries and wrapper/private implementation parity |
| public.assert_same_organization_account | supabase/migrations/20260816233257_zatca_phase1_credit_debit_notes_v122.sql:56 | 2 | Cross-tenant bank/expense/tax/account references rejected |
| public.assert_open_period | supabase/migrations/20260816233257_zatca_phase1_credit_debit_notes_v122.sql:56 | 2 | Closed-period rejection; period-close/post concurrency; reversal date validation |
| public.next_journal_number | supabase/migrations/20260816233257_zatca_phase1_credit_debit_notes_v122.sql:56 | 2 | Parallel posting unique, monotonic per-organization journal numbering |
| public.post_credit_note_core | supabase/migrations/20260816233800_zatca_phase1_note_rpc_guard_v122.sql:3 | 2 | Credit-note atomicity; source balance/over-credit; tax/inventory reversal; tenant guards |
| public.post_sales_invoice | supabase/migrations/20260821165500_atomic_sales_invoice_issue_and_post.sql:123 | 2 | Balanced posting; duplicate-post prevention; sales inventory issue and rollback |
| public.ensure_default_inventory_location | supabase/migrations/20260821195000_fix_regression_defects.sql:58 | 2 | Organization-isolated inventory locations; concurrent creation/idempotence |
| public.post_purchase_invoice | supabase/migrations/20260926131618_mobile_transactional_capability_hardening_v200.sql:55 | 2 | Purchase journal/tax/inventory atomicity; duplicate-post and closed-period guards |
| public.post_payment | supabase/migrations/20260926131618_mobile_transactional_capability_hardening_v200.sql:55 | 2 | Overpayment and double payment; payment/reversal races; bank/tenant references |
| public.create_organization_with_owner | components/onboarding-form.tsx:24 | 2 | Canonical owner identity/membership creation and prevention of second authority |
| public.save_purchase_invoice_draft | mobile/lib/accounting-data.ts:390 | 0 | Draft capability checks; line ownership/totals; invalid quantities; concurrent draft edits; no posting side effects |

post_credit_note_core is explicitly produced by renaming an earlier post_credit_note function. The rename is tracked; its pre-rename executable origin is absent from current main. Therefore absence of a literal CREATE post_credit_note_core alone was not treated as sufficient proof. Historical full-schema/authorization exports contain candidate core bodies. Private create_organization_with_owner and private capability helpers exist; this does not establish missing public wrapper signatures or deployed ACLs. public.save_purchase_invoice_draft is called by mobile/lib/accounting-data.ts and has no definition candidate in the scanned historical SQL.

## Candidate authoritative sources

| Path | Git blob | Candidate commits containing exact blob | Authority |
| --- | --- | --- | --- |
| docs/baselines/production/accounting-production-authorization-2026-08-24.sql | 4dc4310730560fd55855c3b85d6583e0f519a2b2 | 99eb34b838649bf136ffe3b90b3d31e7af802e88; ff535b24c34e3b5a53ede79a2e5a5eb5e4e0a9a3 | Historical committed schema export/rehearsal; engineering validation required before promotion; not confirmed production SQL |
| docs/baselines/production/accounting-production-schema-2026-08-24.sql | 98d9057aff602c1a5b0b46c63ee10fd0599d08ea | 99eb34b838649bf136ffe3b90b3d31e7af802e88; ff535b24c34e3b5a53ede79a2e5a5eb5e4e0a9a3 | Historical committed schema export/rehearsal; engineering validation required before promotion; not confirmed production SQL |
| supabase/rehearsal/003_forward.sql | d639c09922a964bd2e3f58907aa3102efbe35f0a | 99eb34b838649bf136ffe3b90b3d31e7af802e88; ff535b24c34e3b5a53ede79a2e5a5eb5e4e0a9a3; 0acaf0df348f9e5f820828041b9fbdb07833bc58 | Historical committed schema export/rehearsal; engineering validation required before promotion; not confirmed production SQL |
| supabase/rehearsal/001_baseline.sql | d19ace00a6de7edd52de0d6a533223ce45c1bc4e | 99eb34b838649bf136ffe3b90b3d31e7af802e88; ff535b24c34e3b5a53ede79a2e5a5eb5e4e0a9a3; 0acaf0df348f9e5f820828041b9fbdb07833bc58 | Historical committed schema export/rehearsal; engineering validation required before promotion; not confirmed production SQL |
| supabase/rehearsal/004_rollback.sql | 2c57cca446d742c25911879de24de31061c9c624 | 99eb34b838649bf136ffe3b90b3d31e7af802e88; ff535b24c34e3b5a53ede79a2e5a5eb5e4e0a9a3; 0acaf0df348f9e5f820828041b9fbdb07833bc58 | Historical committed schema export/rehearsal; engineering validation required before promotion; not confirmed production SQL |

The tracked stable-baseline governance document names e75c80c8e57f74fd269ad93fbc54f4e9e5f590b4 and asserts prior regression success. That is historical evidence, not an executable production schema. Export/rehearsal candidates were located through the complete remote object graph (61 historical SQL blobs); final candidates are tied to exact blob/commit/path. They must be reviewed for schema-only content, provenance, function signatures, owners/search_path/ACLs, triggers, RLS, views and drift against authorized effective definitions before being promoted. Later September v202/v203/v204 behavior must be reconciled; do not overwrite it with an August export.

## Dependency and test recovery sequence

1. Engineering/database owner selects and authenticates the baseline source. Production is hibernation-blocked; no wake request is permitted here. Preserve historical exports without declaring them current.
2. Reconcile organizations/app_users/membership/roles, branches/fiscal years/periods, accounts/settings, journal headers/lines and posting triggers.
3. Restore reviewed posting and period/number/account helpers locally in a later authorized phase; then sales/purchase invoice functions, payments/allocations and credit-note origin/rename/wrappers.
4. Reconcile inventory location/movement and stock/return functions and constraints; verify journal/inventory/tax changes are one atomic transaction.
5. Run actual two-session financial tests: duplicate post; competing payments; payment versus reversal; period close versus post; overpayment/over-return/insufficient stock; closed-period rejection; tenant-scoped references; immutable posted journals; balance equality and rollback under injected failures.
6. Add equivalent tests for mobile draft creation and authenticated RPC wrapper capabilities. The 25 original regex/source tests are retained but do not establish ledger correctness.

Relations needing baseline reconstruction: public.organization_users, public.app_users, public.user_roles, public.roles, public.organizations, public.contacts, public.sales_invoices, public.credit_notes, public.audit_logs, public.journal_entries, public.sales_invoice_lines, public.credit_note_lines, public.accounting_settings, public.journal_lines, public.tax_codes, public.payment_allocations, public.payments, public.credit_note_allocations, public.items, public.inventory_movements, public.sales_orders, public.sales_order_lines, public.purchase_invoices, public.purchase_invoice_lines, public.inventory_availability_v, public.branches, public.accounts, public.cost_centers, public.projects, public.fiscal_periods, public.fiscal_years, public.currencies, public.purchase_invoice_balance_v. Some references are historical/rollback paths and may be superseded; this inventory is not an effective catalog or permission grant instruction. See accounting-schema-inventory.json for every source line and affected-test mapping.

