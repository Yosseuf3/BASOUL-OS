# BASOUL Accounting — Google Play App Content Draft

Repository preparation only. These answers have not been entered, verified, or submitted in Google Play Console. Reconfirm them against the exact candidate AAB before submission.

## App Access

The app is access-restricted. Google reviewers need a dedicated, non-Production reviewer account backed by a sanitized organization.

Enter the credentials only in Play Console App Access; never commit them to this repository.

- Username/email field: `<REVIEWER_EMAIL — PLAY CONSOLE ONLY>`
- Password field: `<REVIEWER_PASSWORD — PLAY CONSOLE ONLY>`
- Other access information:
  1. Open BASOUL Accounting.
  2. Enter the reviewer email and password, then tap **تسجيل الدخول**.
  3. If the organization chooser appears, select the organization named `<SANITIZED_REVIEW_ORGANIZATION>`.
  4. The dashboard opens after the active organization membership is validated.
  5. Use the horizontal navigation to review Dashboard, Customers, Suppliers, Sales invoices, Purchase invoices, Receipts, and Financial Reports.
  6. The Android application is intentionally read-only. Creation, posting, and financial mutation controls are not part of this mobile release.
- Preconditions to verify before submission:
  - reviewer account is active and not protected by an unavailable second factor;
  - account has an active membership in the sanitized reviewer organization;
  - sanitized records exercise every listed screen;
  - credentials remain valid throughout review;
  - no Production customer or accounting data is exposed.

## Ads

Proposed declaration: **No, the app does not contain ads.**

Evidence: the current Android dependencies contain no advertising SDK, and the app contains no ad display behavior. Recheck the exact candidate dependency tree before submission.

## Target Audience

Proposed audience: **18 and over**. BASOUL Accounting is business accounting software for authorized organization users. It is not designed for children and should not be enrolled in Families policies.

## Content Rating Preparation

Expected questionnaire profile, subject to the exact Console wording:

- no violence, sexual content, profanity, controlled substances, gambling, or simulated gambling;
- no public user-generated content, social feed, chat, or user-to-user communication;
- no location sharing;
- no advertising;
- authenticated display of organization-scoped business and accounting information;
- financial/accounting subject matter, but no consumer banking, lending, investment trading, cryptocurrency exchange, or real-money wagering functionality;
- no in-app purchases in the current Android client.

Complete the official questionnaire in Play Console and retain the resulting rating record. Do not infer the final rating in advance.

## Account Deletion Assessment

Current Android behavior:

- signs in pre-provisioned accounts with email and password;
- does not expose signup;
- does not link or redirect to an external signup flow;
- provides sign-out and an in-app privacy-policy route;
- tells users to contact their organization administrator or the verified developer contact for access removal or eligible deletion requests.

Proposed scope assessment: the special Play requirement for an in-app account-deletion path is not triggered by this exact Android flow because account creation is not available or initiated from the app. All developers must still answer the Data Safety deletion questions.

Required before Console submission:

1. Confirm the candidate still has no signup link or external account-creation direction.
2. Confirm the public privacy page provides a functional and discoverable request channel.
3. Declare retention required for accounting, audit, security, fraud-prevention, or legal obligations accurately.
4. If Android gains any account-creation path, stop and implement both an in-app deletion-request path and a public web deletion-request resource before submission.

## Privacy Policy

- Public URL: `https://accounting.basoul.net/privacy`
- In-app route: `/privacy`
- Verify HTTP availability, developer contact, retention language, and consistency with Data Safety immediately before submission.

## Financial Features Declaration

Describe the app as organization-scoped accounting record visibility and reporting. The current Android client does not provide loans, banking, money transfer, investment trading, cryptocurrency exchange/wallet, insurance purchase, buy-now-pay-later, or real-money gambling. Reconfirm against the Console's current category list and exact candidate behavior.

## Play Console Checklist

- [ ] App Access instructions entered with working reviewer-only credentials.
- [ ] Ads declaration completed as **No ads**.
- [ ] Target audience completed as adult business users.
- [ ] Content rating questionnaire completed from actual behavior.
- [ ] Data Safety answers reconciled with the exact AAB manifest and dependency tree.
- [ ] Account-deletion questions answered consistently with the sign-in-only flow.
- [ ] Financial features declaration completed.
- [ ] Privacy-policy URL accepted and publicly reachable.
