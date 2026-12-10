# Accounting security

Status: PARTIAL. Isolated local source execution only. The PostgreSQL financial model uses the exact historical 2026-08-24 metadata capture, its captured routine ACLs, 12 subsequent canonical migrations and two P2 authorization guards. It is not an attestation of current production definitions, data or permissions.

Two independently versioned authorization defects were reproduced and repaired:

| ID | Before | After | Source |
| --- | --- | --- | --- |
| BAS-P2-CANONICAL-ACTIVE-001 | Inactive canonical member plus active legacy accountant could post | Capability helper requires private.is_org_member before unchanged legacy role matrix; active flows still pass | supabase/migrations/20261122113227_require_active_canonical_accounting_membership.sql |
| BAS-P2-ALLOCATION-TENANT-001 | A payment from A settled invoice B | Existing ALL/authenticated policy now correlates each target invoice organization; insert and retarget reject, own-org direct flow passes | supabase/migrations/20261122113623_enforce_allocation_invoice_organization.sql |

Both forward migrations guard the exact reviewed prior function/policy representation and abort unexpected drift before modification. Function signature, owner/EXECUTE ACLs and policy role/command are retained. These are source fixes verified in the historical model, not production fixes. Existing 32 migrations and financial posting core bodies remain unchanged.

Local metadata: all 47 public/private tables have RLS enabled and all 12 views use security_invoker=true. All 32 SECURITY DEFINER signatures, configs and ACLs are inventoried in security-object-review.json; authenticated tests verify no BYPASSRLS/superuser. Financial wrappers derive the actor from auth.uid and use capability checks; service_role remains privileged and was not used for authorization assertions. Initial fixture ACLs were corrected from captured metadata before final tests.

These facts do not establish every RLS policy or historical PUBLIC-callable routine as safe. Legacy versus canonical role mapping remains a separate governance concern; this phase preserves the approved role matrix. General disbursement/manual-journal RPCs, all ZATCA endpoints and every grant combination are not exhaustively exercised. Current production effective definitions/grants remain BLOCKED. No all-security PASS.

Pinned Gitleaks scans 208 source snapshot files including locks and historical fixtures. One unchanged build-UUID documentation candidate at mobile/BETA2_FINAL_RUNTIME_GATE.md:20 is the Phase 1 false positive; no confirmed credential and no suppression added. No credential was tested or rotated. Root full and production dependency audits report zero advisories. Mobile P1 advisories remain inherited and outside this root dependency change. Phase 1 Semgrep partial parsing limitations remain applicable to unchanged application files; no new whole-source SAST PASS is claimed.
