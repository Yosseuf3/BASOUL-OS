# BASOUL Accounting v1.7.0-rc.1 — Financial Reporting

This release candidate adds a connected financial reporting layer without changing accounting posting rules or Production data.

## New reports

- Period-aware Trial Balance with opening, period and closing debit/credit columns.
- Income Statement with period filters, account-class subtotals and account drill-down.
- Cash Flow Statement based on posted bank/cash movements, excluding internal cash transfers.
- Bank & Cash Ledgers with opening/closing balances and journal drill-down.
- Journal Entry detail view linking report rows back to the accounting entry and, where the source type is known, the operational document.

## Improvements

- General Ledger now keeps opening/running balances correct when a period filter is applied to a selected account.
- Reports home is now a financial reporting hub with statement and ledger navigation.
- Product version metadata is aligned to `1.7.0-rc.1` for Preview validation.

## Accounting invariants

- No posting function is modified.
- No database migration is required.
- Reports read only posted/reversed journal activity already visible to the current organization.
- Cash-flow classification does not force mixed-activity journal entries into an arbitrary category; they are shown as requiring classification.
- Internal transfers between bank/cash accounts have zero external cash-flow effect.

## Release gate

Do not merge until CI/build, authenticated Preview, desktop/mobile responsiveness, Trial Balance equality, Statement of Financial Position equality, Cash Flow reconciliation, tenant isolation and ledger drill-down all pass.
