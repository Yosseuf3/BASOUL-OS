# BASOUL Accounting v1.8 — Accounting Operations Alpha

Version: `1.8.0-alpha.1`

Baseline: Production v1.7 merge commit `a47e6ee1c261846a980a20e8daaa1218718fa00c`.

## Scope

v1.8 introduces controlled journal operations on top of the existing ledger without weakening v1.6/v1.7 posting, reporting, tenant isolation, or fiscal-period safeguards.

### v1.8.1 — Manual Journal Operations

- Save a balanced manual journal as `draft`.
- Edit an existing manual-journal draft only.
- Validate branch, organization, fiscal period, accounts, cost centers and projects.
- Reject control accounts and accounts that do not allow manual posting.
- Require at least two lines.
- Require each line to contain debit or credit, never both.
- Require total debit and total credit to differ by less than SAR 0.005.
- Post only through a dedicated RPC.
- Re-check open fiscal period, account eligibility and balance at posting time.
- Preserve posted-entry immutability.
- Record draft create/update and posting events in `audit_logs`.

### Planned follow-up

- v1.8.2: reversal / adjustment entries.
- v1.8.3: fiscal-period controls.
- v1.8.4: audit trail hardening and release gate.

## Database change

Migration:

`supabase/migrations/20260829203000_manual_journal_operations_v180.sql`

Adds two RPCs only:

- `save_manual_journal_draft(...)`
- `post_manual_journal(...)`

The migration does not create Production transactions and is not applied automatically from this branch.

## Accounting invariants

The implementation must preserve:

- double-entry equality;
- organization isolation;
- open-period validation at posting;
- posted journal immutability;
- existing journal numbering;
- v1.6 supplier settlement and general-disbursement behavior;
- v1.7 Trial Balance, Income Statement, Financial Position and Cash Flow reconciliation;
- existing ZATCA source-document behavior.

## Release gate

Before merge or Production migration:

1. Static migration review against the live schema.
2. Apply on a non-Production environment first.
3. Test draft create/edit and posting with representative accounts.
4. Confirm unbalanced journals fail.
5. Confirm closed-period posting fails.
6. Confirm control/non-manual accounts fail.
7. Confirm cross-tenant access fails.
8. Confirm posted journals cannot be edited through the manual-journal RPC.
9. Re-run v1.6 and v1.7 accounting regression gates.
10. Only then prepare the v1.8 RC merge/release gate.
