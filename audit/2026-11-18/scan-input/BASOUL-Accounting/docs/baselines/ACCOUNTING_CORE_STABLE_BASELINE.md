# BASOUL Accounting Core — Stable Baseline

**Baseline date:** 2026-08-21
**Baseline commit:** `e75c80c8e57f74fd269ad93fbc54f4e9e5f590b4`
**Repository:** `Yosseuf3/basoul-accounting`

## Status

This commit is the approved stable baseline for the BASOUL accounting core after security, performance, ZATCA, inventory, purchasing, sales, returns, and accounting regression hardening.

## Verified capabilities

- Sales invoices and collections
- Purchase invoices and supplier payments
- Inventory posting and shortage/reorder behavior
- Sales returns and purchase returns
- Journal balancing and posting guards
- Posted-journal immutability
- Duplicate posting prevention
- Overpayment and over-return prevention
- Insufficient-stock prevention
- Fiscal-period validation
- ZATCA Phase 1 document controls and VAT guardrails
- Authenticated organization-scoped RLS access
- No direct `anon` or `authenticated` access to ZATCA document sequence storage

## Database hardening state

- `unindexed_foreign_keys`: 0
- overlapping `SELECT` + `FOR ALL` permissive RLS policies: 0
- direct access to `zatca_document_sequences` for `anon`: disabled
- direct access to `zatca_document_sequences` for `authenticated`: disabled
- regression fixtures remaining after tests: 0

## Regression result

The rollback-safe regression suite passed for:

- sales invoice posting and partial/full collection
- inventory issue and sales return restoration
- purchase invoice posting and partial/full payment
- purchase return posting and stock reversal
- accounting/ZATCA failure guards
- authenticated RLS visibility

## Deployment verification

The baseline merge commit reported successful Vercel status after merge.

## Known non-blocking advisory

Supabase Auth **Leaked Password Protection** remains disabled at the project configuration level. This is outside the database migration surface and should be enabled from Supabase Auth settings when the project plan supports it.

## Change-control rule

Future work should preserve this baseline. Functional changes should be introduced through migrations and pull requests with regression verification, and must not weaken accounting invariants, organization isolation, ZATCA controls, or posted-ledger immutability.
