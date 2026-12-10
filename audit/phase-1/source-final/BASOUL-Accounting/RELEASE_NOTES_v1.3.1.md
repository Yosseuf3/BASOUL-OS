# BASOUL Accounting v1.3.1

First official BASOUL Accounting release.

## Highlights

- Stable accounting core baseline established and regression-tested.
- Sales invoices with atomic posting, VAT calculation, journal posting, and ZATCA Phase 1 data generation.
- Customer collections with partial and full settlement, invoice status updates, and balanced journal entries.
- Purchase invoices, supplier payments, VAT input, and payable settlement flows.
- Inventory movements, COGS posting, reorder alerts, sales returns, and purchase returns.
- Credit-note protections against over-return and quantity/value overrun.
- Posting guards for duplicate posting, closed periods, immutable posted journals, insufficient stock, and invalid B2B VAT data.
- Hardened RPC permissions and RLS policies.
- ZATCA sequence access restricted to internal database logic.
- Foreign-key indexes added for database integrity/performance paths.
- Full BASOUL visual foundation across dashboard, navigation, responsive mobile layout, and authentication.
- Company profile, customer/supplier addresses, configurable country/region/city data, logo handling, invoice printing, barcode/QR support, and customer creation from invoice flow.

## Validation

The release baseline passed rollback-safe end-to-end regression tests covering:

- Invoice → ZATCA → journal → partial collection → full collection.
- Inventory sale → COGS → reorder alert → partial return → COGS reversal.
- Purchase invoice → VAT input → payable → partial/full supplier payment.
- Inventory purchase → purchase return → inventory reversal.
- Security and accounting guard scenarios.

No test fixtures were left in production data after validation.

## Known configuration note

Supabase Auth leaked-password protection is still a project-level setting to enable manually in the Supabase dashboard; the connected project tool does not expose that setting.

## Release baseline

- Product version: `1.3.1`
- Stable accounting-core baseline: `e75c80c8e57f74fd269ad93fbc54f4e9e5f590b4`
- Release-preparation branch: `release/v1.3.1`
