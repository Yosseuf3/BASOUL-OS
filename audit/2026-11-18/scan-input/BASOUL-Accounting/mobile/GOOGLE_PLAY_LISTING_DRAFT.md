# BASOUL Accounting — Google Play Listing Draft

This is the launch-preparation copy package. Final Play Console submission remains subject to explicit release approval and exact release-build verification.

## App identity
- App name: BASOUL Accounting
- Arabic name: بسول المحاسبي
- Package: `net.basoul.accounting`
- Suggested category: Finance / Business accounting
- Privacy policy: `https://accounting.basoul.net/privacy`

## Short description — Arabic
إدارة ومتابعة بيانات منشأتك المحاسبية وتقاريرها بأمان من الهاتف.

## Full description — Arabic
بسول المحاسبي هو تطبيق الهاتف المصاحب لمنصة BASOUL Accounting، ويمنح المستخدمين المصرح لهم وصولًا آمنًا إلى بيانات منشآتهم المحاسبية من Android.

يمكنك من التطبيق متابعة لوحة المعلومات، والعملاء والموردين، وفواتير المبيعات والمشتريات، والتحصيلات، ومجموعة التقارير المالية الأساسية، بما في ذلك ميزان المراجعة، وقائمة الدخل، وأعمار الذمم المدينة والدائنة، والتدفقات النقدية، وتقييم المخزون.

صُمم التطبيق بهوية عربية واضحة ودعم RTL، مع جلسات تسجيل دخول مستمرة وعزل للبيانات حسب المنشأة وعضوية المستخدم. النسخة الحالية من تطبيق الهاتف مخصصة للعرض والمتابعة؛ عمليات الإنشاء والترحيل والتعديل المالي تبقى ضمن المسارات المعتمدة في النظام الأساسي.

الميزات الرئيسية:
- تسجيل دخول آمن للحسابات المصرح بها.
- عزل البيانات حسب المنشأة والصلاحيات.
- لوحة معلومات محاسبية مبسطة.
- العملاء والموردون.
- فواتير المبيعات والمشتريات.
- التحصيلات.
- ستة تقارير مالية رئيسية.
- دعم العربية وRTL.
- استعادة الجلسة وسياق المنشأة بعد التحقق من العضوية.
- معالجة آمنة لحالات انقطاع الاتصال وإعادة المحاولة.

BASOUL Accounting — وضوح محاسبي أينما كنت.

## Short description — English
Securely view your organization’s accounting data and financial reports on Android.

## Full description — English
BASOUL Accounting is the Android companion to the BASOUL Accounting platform, giving authorized users secure access to organization-scoped accounting information from their phone.

The app provides a focused dashboard, customer and supplier records, sales and purchase invoices, receipts, and core financial reporting including Trial Balance, Income Statement, Accounts Receivable Aging, Accounts Payable Aging, Cash Flow, and Inventory Valuation.

BASOUL Accounting is Arabic-first with RTL support, persistent authenticated sessions, and validated organization membership. The current mobile application is designed for secure viewing and monitoring; financial creation, posting, editing, and other accounting mutations remain within the approved core-system workflows.

Key capabilities:
- Secure authenticated access.
- Organization and role isolation.
- Accounting dashboard.
- Customers and suppliers.
- Sales and purchase invoices.
- Receipts.
- Six core financial reports.
- Arabic and RTL support.
- Validated organization-context restoration.
- Safe offline and retry handling.

## Store assets and exact release-build capture
- [x] Canonical BASOUL app-icon source and integrity contract prepared.
- [x] Corrected 1024x500 feature-graphic candidate prepared with unclipped title and tagline. The prior graphic is retained as `store-assets/BASOUL-Play-Feature-1024x500-v1-reference.png`.
- [ ] Final launcher icon visual verification on the exact new release candidate.
- [ ] Phone screenshots from the exact new release candidate using a sanitized, non-Production dataset (Arabic UI preferred).
- [ ] Final screenshot captions checked against exact release behavior.

Required representative phone captures:

1. Dashboard with sanitized counts and no personal data.
2. Customer list with clearly fictional/sanitized organization records.
3. Sales or purchase invoice list with sanitized identifiers and amounts.
4. Financial reports menu plus one representative report result.
5. Optional organization-selection screen when demonstrating multi-organization access adds genuine value.

Do not use Production customer, supplier, invoice, payment, tax, email, phone, or organization identifiers in store screenshots. Do not present invented values as live Production data.

## Policy declarations to finalize in Play Console
- [x] Public privacy-policy route implemented in source.
- [x] Privacy policy exposed inside Android navigation.
- [x] Data Safety engineering draft prepared.
- [x] Repository-side App Access, ads, target-audience, content-rating, and account-deletion preparation documented in `GOOGLE_PLAY_APP_CONTENT_DRAFT.md`.
- [ ] Verify exact AAB/APK manifest permissions.
- [ ] Complete final Data Safety answers from exact production build/configuration.
- [ ] Confirm verified developer privacy contact in Play Console.
- [ ] Complete content rating and applicable App Content declarations.

Copyright © 2026 ELSHENAWY RADWAN. All rights reserved.
