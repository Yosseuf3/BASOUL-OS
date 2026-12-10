# BASOUL Accounting — Google Play Data Safety Draft

This document is a pre-submission engineering inventory based on the current Android client and repository. Final Play Console declarations must be checked against the exact release build and production service configuration before submission.

## App identity
- App: BASOUL Accounting
- Package: `net.basoul.accounting`
- Developer: ELSHENAWY RADWAN
- Public privacy policy target: `https://accounting.basoul.net/privacy`

## Current Android client behavior
The Android client signs users in to accounts provisioned for authorized organizations and exposes read-only accounting data. It does not currently provide self-service account creation or financial/accounting mutation controls.

## Data types processed by the app
### Account information
- Email address / authenticated account identifier.
- Authentication session/token material managed by Supabase Auth and persisted in application storage.
Purpose: authentication, account management, session continuity, fraud/security protection.

### Organization and authorization data
- Organization membership identifiers.
- Role codes and default branch identifiers.
- Organization display/legal name.
Purpose: app functionality, authorization, tenant isolation, personalization of organization context.

### Business and accounting records
Depending on the organization data, the app can retrieve:
- Customer and supplier business records, including business contact details when present.
- Sales and purchase invoice data.
- Payment/receipt data.
- Ledger/account balances and financial report data.
- Inventory valuation/reporting data.
Purpose: core accounting app functionality.

Important distinction: BASOUL Accounting customer/supplier contacts are records stored in the BASOUL Accounting database. The Android client does not currently request broad access to the user's device address book.

## Sharing / service providers
The current client uses Supabase for authentication and data services. Data transmitted to Supabase infrastructure is necessary to provide the service and should be declared consistently with the final production infrastructure and Supabase contractual/data-processing configuration.

No advertising SDK or analytics SDK is present in the current mobile `package.json`.

## Device permissions observed from current product scope
The current mobile code does not rely on location, microphone, camera, SMS, call log, or broad Contacts permission for core functionality. Verify the exact generated Android manifest from the release build before Play Console submission because native dependencies can contribute permissions.

## Security controls
- Authenticated Supabase sessions.
- Canonical membership validation before organization access.
- Organization-scoped queries and RLS-backed service boundary.
- No privileged Supabase service-role key in Android client.
- HTTPS/TLS service endpoints.
- Local selected-organization context is treated only as convenience state and revalidated against active membership before use.

## Retention and deletion
Retention is governed by operational, audit, accounting, legal, and regulatory obligations for organization records. Eligible deletion/removal requests require identity/authorization verification.

The current Android app only signs in accounts that were provisioned elsewhere. It does not create accounts and does not link or direct users to an external account-creation flow. On that exact behavior, the Play requirement for an in-app account-deletion path is not triggered. The mandatory Data Safety deletion questions must still be completed, and the published privacy policy must continue to provide a discoverable way to request access removal or eligible data deletion.

Reassess this conclusion before submission and whenever Android adds signup, links to web signup, or otherwise directs a user to create an account. If any such path exists, both an in-app deletion-request path and a functional web deletion-request resource are required.

## Pre-submission verification checklist
- [ ] Confirm exact production Supabase project/service region and contractual data handling.
- [ ] Inspect exact release AAB/APK Android permissions/manifest.
- [ ] Confirm whether any release-build SDK adds analytics, diagnostics, or identifiers beyond the current dependency inventory.
- [ ] Confirm the Play Console developer contact used for privacy inquiries.
- [x] Current Android account flow reviewed: sign-in only, with no in-app or linked external signup path.
- [ ] Ensure Data Safety answers match the published privacy policy and exact release behavior.
- [ ] Re-review whenever dependencies, permissions, authentication, analytics, storage, or data flows change.

Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.
