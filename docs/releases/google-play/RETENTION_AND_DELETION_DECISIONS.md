# Retention and account-deletion decisions — owner review, November 1, 2026

Status: NOT APPROVED / NOT PUBLISHED. Production HOLD. This is a factual implementation inventory and proposed operating decisions, not a newly adopted retention schedule. No production data was modified. Asset provenance audit is closed under the owner's confirmation; it is not reopened here.

Update: the owner subsequently approved manual verified requests, owner as temporary operator, the support inbox, internal provisional30-day target and preservation of others' shared records. These choices are no longer pending approval. No public SLA or invented provider/backup schedule is approved. See ACCOUNT_DELETION_OPERATIONS.md for the adopted procedure and current incomplete end-to-end test boundary. The older alternatives below are retained as decision history, not repeated approval requests.

## Actual retention, deletion and exceptions

“No verified fixed period” means no enforceable duration was established by examined code/catalog/configuration. It does not prove infinite retention or exclude an unknown external process.

| Category | Actual configured retention | Existing deletion action | Exceptions / gaps | Evidence |
| --- | --- | --- | --- | --- |
| Account/profile/auth identity | No verified account TTL | No complete self-service deletion UI/API or coordinated erasure service found | Auth deletion is not safe by default: CASCADE, RESTRICT and NO ACTION dependencies; session revocation and shared ownership require review | Mobile auth/account source; prior live auth.users FK catalog |
| Local Android session/context | Persisted locally for sign-in; no verified app-specific fixed lifetime | Sign-out/local context clearing, subject to SDK session behavior | Clearing local state does not erase server records or prove all tokens are invalidated | mobile/src/config/supabase.ts; mobileAuth.ts; organizations/context.ts |
| Organization membership | No verified TTL | Membership/status removal controls access | Not account erasure; shared organization records may remain | organization_memberships; mobile/src/services/organizations.ts |
| Projects, tasks, notes/comments and relationships | No verified general TTL | Authorized record operations where implemented; archive/history safeguards where applicable | No safe account-wide cascade; preserve others' records and history; no statutory retention period established | workspace.ts; task services; prior live FKs/policies |
| File metadata / project files | No verified TTL | deleteProjectFile removes Storage object then metadata row | Two distinct operations; storage success then row failure can leave a dangling reference. Not atomic account deletion and not proof of provider backup erasure | lib/projects/project-file-service.ts: deleteProjectFile |
| Drawings / uploaded documents / images | No verified TTL | Explicit Storage.remove in upload failure/recovery paths | Cleanup on failed upload is not a general purge or account-erasure workflow | mobile/src/services/workspace.ts; architectural-analyze-v2 |
| Notifications | No verified fixed period | Authorized read-state/record operations, not coordinated account erasure | Revocation/access restrictions do not establish physical deletion | Mobile workspace/notification services |
| Activity/audit records | No verified universal or statutory term | Live activity_events has authorized UPDATE/DELETE policies | Do not claim immutable retention; legal/security categories and periods not adopted | Prior live catalog/policies; activity-service.ts |
| Invitations | Seven-day default validity, not retention | Expiration prevents use; no verified seven-day physical purge | Expired rows may persist; validity is distinct from erasure | Prior live invitation defaults/catalog |
| AI memories / analysis results | No universal fixed interval; memory expiry/cutoff is configurable, not a general default | r1_expire_memories marks retention_state expired; not DELETE | Selected file bytes can be sent externally; no universal erasure/training claim | Live function catalog; prior function definition; architectural-analyze-v2 |
| Provider processing/logs | Exact effective periods UNVERIFIED | Subject to actual provider account/contract/request procedures | OpenAI store:false does not prove zero logging; effective BASOUL AI downstream providers remain unverified | Function source and provider configuration evidence packet |
| Backups / operational copies | No verified configured retention period | No verified complete backup-erasure lifecycle | Supabase Free plan UI excludes scheduled project backups; offered paid seven-day feature is not current configuration. Do not infer absence of all provider copies | Prior read-only Backups UI evidence |

Current catalog recheck found r1_expire_memories but no matching general account-purge/retention function in public/private; pg_cron/pg_partman were not returned. External automation is not thereby excluded. Source search again found explicit Storage.remove but no complete account-deletion handler in examined application paths.

## What the product actually supports

Published Build34 does **not** provide verified self-service account deletion, and the proposed public request guide is not deployed or an adopted fulfillment service. A support email exists; an email address alone does not prove deletion is fulfilled. Local /account-deletion and /privacy pages are bilingual review drafts. The prepared Mobile links are not in Build34. No new binary is justified merely to move an existing artifact between tracks.

## Specific choices requiring owner action

| Decision | Choices | One recommendation and execution boundary |
| --- | --- | --- |
| Fulfillment model | A: adopt a tracked, identity-verified manual deletion-request process; B: build automated self-service erasure first | **A**, initially. Assign the approved support operator; use private request IDs, scope review, shared-record handling, Storage reconciliation and completion evidence. Test on isolated fixtures before representing it as operational. No production deletion is authorized by this document. |
| Processing deadline | A: adopt a 30-calendar-day target after verified identity/scope, with any lawful extension explained individually; B: specify a different jurisdiction-reviewed target | **A as a proposed operating target only**, subject to owner/legal confirmation and demonstrated staffing/test fulfillment. It is not a current configured duration, a universal legal deadline or a guarantee already implemented. Do not publish it before adoption. |
| Active workspace content | A: retain while needed for the active account/workspace, with verified deletion requests and periodic review; B: introduce fixed age-based automatic purging | **A**, since fixed purge jobs do not exist and automatic deletion could destroy shared records. This is a proposed purpose-based criterion, not proof of current periodic review. Owner must identify the reviewer/review cadence; do not claim it operates yet. |
| Legal/security exceptions | A: no blanket exception; identify specific category, lawful basis, duration/criteria and access restriction before withholding data; B: owner supplies an existing documented statutory schedule | **A** until evidence of B exists. No invented audit/security term or automatic exemption. Absence of evidence is not a legal finding that retention is unnecessary. |
| Provider/backups | A: verify effective contracts/configuration and disclose their real lifecycle; B: procure/configure a different lifecycle under a separate approved change | **A**. Do not promise full immediate deletion from all copies or seven-day backup expiry. Unknown provider facts must be resolved before final Data Safety/policy. |

Publisher identity remains a separate concrete input: identify the responsible legal individual/entity for this Personal developer account, using its accurate approved public-facing name. Do not copy a private address/identifier into public policy without a justified requirement and owner authorization.

## Review text, not an effective policy

English: BASOUL OS currently has no automatic account-deletion function. The proposed process lets a verified account holder request review of account and associated personal-data deletion through the approved support address. Shared workspace records and provider copies require separate examination; sign-out, membership removal and archiving are not erasure. No fixed automatic retention or complete backup-deletion period has been established. The operator, approved retention criteria, request handling deadline and lawful exceptions must be finalized before publication.

العربية: لا يتوفر حاليًا حذف آلي مثبت للحساب في BASOUL OS. يتيح الإجراء المقترح لصاحب الحساب، بعد التحقق من هويته، طلب مراجعة حذف الحساب والبيانات الشخصية المرتبطة به عبر بريد الدعم المعتمد. تتطلب سجلات مساحة العمل المشتركة ونسخ مزودي الخدمة مراجعة مستقلة؛ ولا يعادل تسجيل الخروج أو إزالة العضوية أو الأرشفة محو البيانات. لم تثبت مدة عامة للحذف الآلي أو دورة مكتملة لحذف النسخ الاحتياطية. يجب حسم المسؤول ومعايير الاحتفاظ والمهلة والاستثناءات المشروعة قبل النشر.

Full bilingual review pages remain app/privacy/page.tsx and app/account-deletion/page.tsx. Data Safety stays a partial draft; do not infer provider sharing exemptions, no collection or a fulfilled deletion capability from these proposals.
