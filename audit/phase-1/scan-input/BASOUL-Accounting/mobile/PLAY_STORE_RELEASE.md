# BASOUL Accounting — Google Play Release Dossier

Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.

## Canonical Android identity

- App name: `BASOUL Accounting`
- Package: `net.basoul.accounting`
- Version/versionCode: `0.1.0` / `1`
- Expo project: `@yosseuf/basoul-accounting-mobile`
- EAS project ID: `dd22950d-5cf3-42b4-af27-082e2f162839`
- Existing EAS-managed keystore ID: `PbLeIb4LvT`
- Expo SDK: `57`
- Android target SDK: API 36 (Expo SDK 57 default)

## Validated release baseline

- Source commit validated on physical device: `c861311ec324f554db5d8b56262f79129b3bdb3f`
- Production Internal EAS Build: `e2857e0f-38f4-489f-b50a-58364884f328`
- Physical-device Production authentication: PASS
- Physical-device functional gate: PASS
- Gate record: GitHub Issue #85, closed/completed

## Store listing draft

### Arabic title
بسول المحاسبي

### English title
BASOUL Accounting

### Short description — Arabic
وصول آمن وسريع لبيانات بسول المحاسبية والتقارير المالية من الهاتف.

### Short description — English
Secure mobile access to BASOUL accounting data, operational records, and financial reports.

### Full description — Arabic
بسول المحاسبي هو تطبيق الهاتف لمنظومة BASOUL Accounting. يتيح للمستخدم المصرح له الوصول إلى لوحة المعلومات وبيانات العملاء والموردين وفواتير المبيعات والمشتريات والتحصيلات والمدفوعات والتقارير المالية، مع الحفاظ على سياق المنشأة والصلاحيات المعتمدة في النظام الأساسي. النسخة الحالية مهيأة للاستخدام المحاسبي المحمول الآمن وتركز على القراءة والمتابعة دون تجاوز مسارات الإنشاء أو الترحيل أو التعديل المالي المعتمدة في النظام الأساسي.

### Full description — English
BASOUL Accounting is the mobile companion for the BASOUL Accounting system. Authorized users can securely access the dashboard, customers, suppliers, sales and purchase invoices, collections and payments, and financial reports while preserving the organization and role context defined by the core accounting system. The current mobile release focuses on secure accounting visibility and monitoring without bypassing the approved creation, posting, or financial modification workflows in the core system.

## Play Console app-content preparation

The following declarations must be completed from the actual Production behavior before Production rollout:

- Privacy policy URL: REQUIRED before Production rollout; use a public HTTPS page that accurately describes BASOUL Accounting data practices.
- Data safety: declare only data actually collected/processed by the app and Supabase backend. Do not infer or over-declare.
- Ads: current mobile dependency set contains no advertising SDK; confirm `No ads` in Play Console unless implementation changes.
- Target audience: business/accounting users; do not classify as a children-directed app.
- Content rating: complete the Play Console questionnaire from actual functionality.
- Account deletion: mobile currently exposes sign-in rather than account creation; verify Play Console requirement against the Production account-management flow before declaration.
- App access: provide reviewer access instructions if Google requires credentials to reach authenticated content. Never place a real owner password in the repository.

## Required store assets

- High-resolution app icon: use the approved canonical BASOUL app icon only.
- Feature graphic: produce from approved BASOUL visual language without altering the canonical symbol.
- Phone screenshots: use real Production/Internal validated screens with no secrets or unnecessary personal data visible.
- Arabic and English listing copy.

## Release sequence

1. Run `npm ci --include=dev --no-audit --no-fund`.
2. Run `npm run launch:check` and require PASS.
3. Verify Expo identity is `yosseuf`.
4. Build signed AAB with the existing EAS-managed keystore:
   `npx eas-cli@latest build -p android --profile production --non-interactive`
5. Record EAS Build ID, AAB URL, size, checksum where available, package, versionCode, target API, and signing reuse status.
6. Ensure the Google Play app exists for package `net.basoul.accounting`.
7. Configure/upload a least-privilege Google Play service-account credential to EAS, or upload the AAB manually in Play Console. Never commit the JSON key.
8. First Play upload: internal testing track unless account policy requires another path.
9. Complete store listing and App Content declarations.
10. If the developer account is a personal account created after 2023-11-13, satisfy Google’s mandatory closed-test requirement before applying for Production access.
11. Promote the validated build to Production and submit for Google review.
12. Record Play Console release identifiers and final review/publication status in Issue #86.

## Release invariants

- Do not change package `net.basoul.accounting`.
- Do not rotate or replace Android signing credentials.
- Do not expose Google, Expo, or Supabase secrets.
- Do not mutate Production Supabase/Auth/RLS/data for store publication.
- Do not redraw or replace the approved BASOUL symbol when recoverable from canonical assets.
