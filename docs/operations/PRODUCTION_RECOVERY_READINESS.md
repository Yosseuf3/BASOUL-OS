# Production recovery readiness — 2026-10-27

Decision: **HOLD for production promotion. Recovery rehearsal PASS; Web is ready for explicit P0 migration approval. Android release remains BLOCKED.** No production migration, deployment, rollback, signing change or security exception was performed.

## Verified recovery

Production identity: `okghyypmkymxvtsuvdvb`; staging: `ogqdfucxwjutkpoahezn`. PostgreSQL source version: 17.6.1.166.

The production snapshot was exported at `2026-10-26T16:54:00.843Z`. Official PostgreSQL `pg_dump` custom archive and `pg_dumpall --roles-only --no-role-passwords`, using Supabase CLI linked credentials, captured all database schemas rather than only application schemas. Storage SDK downloads captured the six referenced object bodies; source versions and metadata were subsequently verified unchanged.

Encrypted recovery bundle is outside Git at `E:\Codex\Backups\BASOUL-OS\recovery-20261026`. AES-256-GCM artifacts use a Windows DPAPI CurrentUser protected key; Windows ACLs permit only the current user and SYSTEM. Authentication round-trip and deliberate ciphertext-tamper rejection passed. No plaintext database backup is retained. Do not commit or publish this directory or decrypted contents.

The independently packaged bundle was restored without a network or host ports, using the official Supabase PostgreSQL image `17.6.1.166@sha256:b3bfedb107413abb3b8cb0d0874b0414a1dceb3d55bc0c778de6ad22d1f7dc86`. Plaintext restore data existed only in container tmpfs; Docker logging was disabled. The container was stopped and removed.

Final receipt: `restore-status.json`, completed `2026-10-26T22:35:59.116Z`, **24/24 PASS**:

- 71 tables, 451 rows: every table count and canonical SHA-256 content hash matched the exported snapshot.
- Six Storage objects decrypted, restored and verified byte-for-byte.
- Database owner, encoding, ICU locale, connection privileges, schemas, tables, 248 functions, policies, roles, memberships and default ACL metadata matched source.
- Bootstrap used the actual production OID10 role `supabase_admin`. Exact recorded ownership/ACLs were reconciled for two extension schemas and 49 extension functions that native extension initialization recreated differently. No restore errors or privilege differences were ignored.
- Both P0 migrations applied on the restored production schema with RLS enabled. Authenticated CRUD, cross-tenant denial and invitation authorization regressions passed using transactional synthetic fixtures. Original production rows and values remained unchanged.
- Transactional migration rollback restored original metadata exactly. This proves abort/recovery rehearsal, not authorization to restore vulnerable policies during an operational incident.

Recovery limitations: DPAPI recovery currently requires this Windows profile/machine. Portable key escrow and independently located encrypted backup copies have **not** been verified. Database role passwords, hosted provider settings, signing secrets and platform configuration are not exported; they require their existing secure provisioning mechanisms. Vault contained zero secret rows at capture. Logical restore does not recreate an entire hosted Supabase control plane or prove production RTO. Backup freshness/RPO must be reassessed immediately before migration.

Client connections used TLS `verify-full` with the official Supabase CA. Global production SSL enforcement was observed disabled and was not changed; the pooler-to-database hop reported non-TLS. Do not describe this as verified end-to-end TLS.

## Exact P0 approval packet

Target **production `okghyypmkymxvtsuvdvb` only**, after renewed read-only preflight and explicit owner approval:

| Migration | Git blob at main | SHA-256 of packaged local bytes |
| --- | --- | --- |
| `20261025043233_project_files_organization_correlation.sql` | `4196620fc5254668effff6a820868afdf2f8e1fd` | `C00EEC3002D344EEAA9D337401DC310E4DBEEE87A3E41672E1747195C48DE504` |
| `20261025043328_invitation_owner_null_guard.sql` | `214b790a88b04cd553346c21fc54f825af15604f` | `EC7A7F9D8B8A9A129BE980C30EDD25CECAEB5CACF631C0F701F2FC039391BCCF` |

Local byte hashes include checkout line endings; use Git blob identity when comparing repository content. Exact packaged copies are under the private bundle's `p0-migrations` directory.

Latest production read-only preflight: neither P0 migration is recorded; four project-files policies still contain the defective organization comparison; zero existing cross-organization project/file relationships were found; both expected invitation signatures exist. Zero observed inconsistent rows does not eliminate authorization exposure. Staging already has the fixes and passed authorization checks.

Execution checklist, **not executed on production**:

1. Obtain explicit approval for these two exact migrations and target. This does not authorize Web promotion.
2. Verify backup/key readability, freshness, available recovery operator and schema drift; pause if changed.
3. Review current policies, function signatures, migration history, RLS and dependency compatibility against the tested receipt. Abort on mismatch.
4. Apply using the supported migration mechanism with transactional failure handling and migration-history recording; verify readback and non-destructive authorization checks.
5. On pre-commit failure, abort the transaction. After commit, prefer fail-closed correction forward; do not reintroduce the vulnerable policies. A complete data restore is an incident operation requiring separate explicit authorization.
6. Retain the backup and P0 fixes during any Web rollback. Obtain separate final production promotion approval only after post-migration checks pass.

## Web release evidence

| Gate | Status | Evidence |
| --- | --- | --- |
| Main / PR | PASS | PR #177 merged; main `95cf6237e2cd463346294cb14293d8c4db5acca7`; tested source `85c93db36552a982025772b168e849382235e667` has identical tree. |
| Web CI | PASS | Main run `40354289589`; Web quality, production dependency audit, lint, TypeScript, build and PostgreSQL authorization checks passed; 268/268 Web tests. Unchanged code did not require repeating these suites. |
| Preview | PASS | `dpl_AGKsxtiiwinPwWawHoTFWTh6r9dU`, READY; https://yosseuf-ofmi5m56l-yosseuf-os.vercel.app . |
| Current hosted integration | PASS | 11/11 staging checks: authenticated Web-to-private-CAD health, organization/workspace resolution, projects/tasks/notifications/audit loading, organization switching, actual DWG (67 entities) and DXF (68 entities). Private receipt `hosted-smoke-results-20261027.json`. Earlier broader 20/20 suite remains separate historical evidence. |
| Recent runtime errors | PASS, bounded | Preview error query returned zero records, complete pagination, no excluded intervals, for `2026-10-26T22:20:23.697Z`–`22:35:23.697Z`. This is not a guarantee of indefinite stability. |
| Production unchanged | PASS | `os.basoul.net` still points to `dpl_BnYMfmsikTof1JU4H8V9PvUA7dCg`, READY. |
| Rollback metadata | PASS | Protected `dpl_AKVpBDkXtdE83XRcmgrwr69euGSj` READY and `isRollbackCandidate:true`; no rollback in progress. Actual production rollback NOT TESTED intentionally. |
| Registry capacity | PASS, narrow headroom | Last verified 49/50 images. No new deployment/cleanup this recovery task. Recheck immediately before staging a release. Historical rollback CAD digest was already absent before cleanup: cold container reprovision is not proven by rollback eligibility. |
| Production P0 activation | BLOCKED on approval | Isolated rehearsal passed; production application remains explicitly unapproved. |

Recovery procedure: retain the protected deployments, verify candidate eligibility and runtime dependencies before an authorized rollback, preserve schema compatibility and P0 authorization fixes, then verify domain assignment and critical flows. No promise of cold rebuild/reprovision is made for a missing historical image. Main's Git-triggered Vercel deployment remains disabled; no feature activation was performed.

## Android and remaining release decisions

Fresh strict Mobile audit still fails with **five HIGH package entries**, representing two underlying advisories: node-forge `1.4.0`, [GHSA-86w9-cpqp-85rv](https://github.com/advisories/GHSA-86w9-cpqp-85rv), and Zod `3.25.76` through Expo CLI, [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). Expo CLI `57.0.32` remains the compatible current CLI checked. No patched node-forge release was available; the Zod advisory fix `4.6.6` does not satisfy the existing Zod 3 contract. Parent entries are not separate independent flaws.

No incompatible upgrade, override, suppression, crypto patch or exception extension was applied. Existing temporary exceptions expire `2026-10-30T00:00:00Z`; they are not permanent fixes. Strict Android release/APK security guards remain enforced. Current-source APK and physical-device validation remain NOT TESTED because security is blocked. Web eligibility is assessed separately from Android tooling, under existing mandatory shared checks.

**Next required owner action:** approve the exact tested P0 production migrations and target after accepting the documented recovery scope and freshness. Production promotion requires a subsequent separate final approval. Android requires a supported compatible fix or a separately explicit reviewed risk decision; none is assumed here.

No application source, dependencies, production records, production policies, deployment assignments or signing credentials changed during this recovery task. Existing untracked work and `error.log` were preserved. UI/UX work remains deferred.
