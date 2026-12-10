# BASOUL Accounting

Modern multi-tenant accounting application built on Next.js and Supabase.

## Current baseline

- Accounting Core v0.4: ledger, VAT, sales/purchases posting, payments, credit notes, reversals, opening balances, period locks, bank reconciliation, audit trail and financial reporting.
- Application Layer v0.5: Supabase Auth, company onboarding, RBAC, dashboard and chart of accounts.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for the BASOUL Accounting Supabase project.
3. Run `npm install`.
4. Run `npm run dev`.

## Security model

- Owner/Admin: organization administration.
- Accountant: accounting operations.
- Viewer: read-only access.
- Row Level Security enforces organization isolation in Supabase.

Copyright © ELSHENAWY RADWAN. All rights reserved.
