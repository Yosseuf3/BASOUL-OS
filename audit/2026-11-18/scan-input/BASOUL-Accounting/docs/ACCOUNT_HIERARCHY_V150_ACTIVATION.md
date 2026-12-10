# BASOUL Accounting v1.5 — Chart of Accounts hierarchy activation

The professional hierarchy requires migration `20260828214000_account_hierarchy_v150.sql` to be applied to the Accounting Supabase project before application code begins reading/writing `parent_account_id` and `account_class`.

The migration is additive: it preserves account IDs, codes, postings, journal lines and balances. It adds a self-referencing parent and a persisted accounting classification, then safely classifies existing accounts.

Production activation gate:
1. Apply migration to `qwvipqxjrfgdpaoumkns`.
2. Verify `accounts.parent_account_id` and `accounts.account_class` exist.
3. Verify all existing accounts retain their IDs/codes.
4. Deploy hierarchy-aware AccountForm and Accounts page.
5. Run invoice/posting regression and trial-balance reconciliation.
