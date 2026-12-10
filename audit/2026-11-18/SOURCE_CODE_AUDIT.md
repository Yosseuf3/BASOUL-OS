# BASOUL source audit

Status: PARTIAL. Canonical default-branch snapshots were acquired for all six repositories. All 1310 tracked files were inventoried; 1273 text files received automated full-content pattern/AST review and 37 binary assets were inventoried and hashed. This is not a claim of line-by-line human review of every file. No source/assets were remediated.

| Repository | Exact commit | Files | Automated text review | Binary | Missing |
| --- | --- | ---: | ---: | ---: | ---: |
| Yosseuf3/BASOUL-OS | 9aaa8cc6e22be2dc6abc512dfb918099d457c615 | 589 | 555 | 34 | 0 |
| Yosseuf3/BASOUL-Accounting | 28820e1703613783f918b64dc4ce9015637ab7e8 | 197 | 194 | 3 | 0 |
| Yosseuf3/BASOUL-AI | 0566689695f1290803a618618ecb8f215479b90b | 241 | 241 | 0 | 0 |
| Yosseuf3/BASOUL-Design-System | c9dc700e62d8de87ce10b9afc9fb0e6b5b3022d1 | 57 | 57 | 0 | 0 |
| Yosseuf3/yosseuf-hq | d3050901985784a87d181bb638d210dc566d7db7 | 130 | 130 | 0 | 0 |
| Yosseuf3/YOSSEUF-R2-Research-Lab | 57add42ee2f98247b40e4e36441533825d6b01a5 | 96 | 96 | 0 | 0 |

Per-file path, canonical Git blob, local SHA-256, line count, content-match result and manual-review flag are in evidence/<repository>/file-review-ledger.json. CRLF conversion is accounted for byte-wise. Generated build outputs, node_modules and untracked pre-existing user material are outside canonical source scope. Branches/tags are snapshotted, not exhaustively audited as independent code revisions.

## Methods and limits

Source scanner reads every canonical text file, scans five redacted credential patterns, indexes SQL DDL/grants/policies, and computes TypeScript AST decision complexity. Complexity counts if/loops/cases/catch/conditional/boolean/nullish decisions per function, excluding nested functions from their parent. See evidence/complexity.json and sql-object-index.json. Pattern absence does not prove secret absence; full Git-history credential scanning was NOT TESTED. Semgrep 1.143.0 was attempted with a small local rule set but is BLOCKED: first a Pydantic import incompatibility, then registry resolution unavailable on retry. No Semgrep SAST PASS is claimed. See evidence/sast-first-result.json, semgrep-first-attempt.log, sast-result.json and sast-install.log. The custom AST/pattern scan completed but does not replace comprehensive SAST.

Targeted manual analysis covered CAD/scene APIs, trusted tenant resolution, OS-to-AI proxy and AI authority gate, accounting posting/reversal migrations and ACLs, RLS correlation/invitation repairs, CI/build/release manifests, Python conversion service, mobile identities, design boundary and HQ lifecycle authority. Next.js bundled route-handler documentation was read before interpreting APIs. Runtime cast/type assertions were not treated as validation.

## Findings

SECURITY_FINDINGS.csv is the authoritative complete register; every row includes severity, confidence, status, repository, exact commit, path and line range, evidence, impact, reproduction, remediation and acceptance test. Dependency advisory matches are confirmed package-range matches, not confirmed exploits.

### ACC-CONCURRENCY-001: Payment/reversal safety cannot be established for all write paths

POTENTIAL · HIGH · MEDIUM

Repository: Yosseuf3/BASOUL-Accounting; commit: 28820e1703613783f918b64dc4ce9015637ab7e8; source: supabase/migrations/20260928134730_canonical_purchase_invoice_reversal.sql:43-52.

Evidence: Reversal locks purchase_invoices before allocation/balance checks; supplier-payment helper also locks parent. Direct payment_allocations write policy remains present and core post_payment body is absent.

Impact: Concurrent allocations via other paths could bypass the shared parent locking protocol; no exploit or ledger corruption confirmed.

Reproduction: Review migration 20260926131618 payment_allocations_org_write and 20260927084006 supplier helper; local full-core race NOT TESTED.

Remediation: Restore core SQL, enforce identical invoice locking/reversal checks for every allocation and posting path, and add database constraints where possible.

Acceptance test: Concurrent payment/reversal schedules yield at most one valid outcome; no paid-and-reversed invoice, duplicate journals or negative outstanding; direct allocation writes cannot bypass checks.

### ACC-REPRO-001: Accounting web dependencies are not reproducibly locked

CONFIRMED · HIGH · HIGH

Repository: Yosseuf3/BASOUL-Accounting; commit: 28820e1703613783f918b64dc4ce9015637ab7e8; source: package.json:13-22.

Evidence: Canonical tree has no root package-lock.json/yarn.lock/pnpm-lock.yaml; all root dependencies use latest. evidence/BASOUL-Accounting/install.log shows npm ci ENOLOCK/EUSAGE.

Impact: Clean builds and advisory results cannot be tied to a stable dependency graph for the audited web commit.

Reproduction: node audit/2026-11-18/run-checks.mjs BASOUL-Accounting install

Remediation: Pin compatible dependency versions and commit a root lockfile under supported Node 22.

Acceptance test: Fresh npm ci --ignore-scripts succeeds without lock changes; repeat builds resolve identical dependency graph.

### ACC-SCHEMA-001: Production accounting function bodies are not fully versioned

CONFIRMED · HIGH · HIGH

Repository: Yosseuf3/BASOUL-Accounting; commit: 28820e1703613783f918b64dc4ce9015637ab7e8; source: supabase/migrations/20260926143900_mobile_purchases_receipts_payments_v202.sql:7-7.

Evidence: Migration explicitly refers to production schema rather than full definitions; no tracked CREATE FUNCTION definitions for post_credit_note_core, post_payment or assert_open_period.

Impact: Fresh migration replay, period-lock verification and exact accounting core review cannot be completed from source alone.

Reproduction: Search all canonical SQL for CREATE FUNCTION definitions of the named core functions; compare sql-object-index.json.

Remediation: Commit a reviewed baseline and complete migration bodies, preserving deployed signatures and ACLs.

Acceptance test: Empty local PostgreSQL can reconstruct the schema and run ledger, payment/reversal, period-lock and credit-note tests with no production dependency.

### AI-ENV-001: Tenant authority silently falls back to legacy environment

CONFIRMED · HIGH · HIGH

Repository: Yosseuf3/BASOUL-AI; commit: 0566689695f1290803a618618ecb8f215479b90b; source: packages/tenant-context/server.ts:42-43.

Evidence: evidence/reproductions.json AI-ENV-001: legacy-only authority accepted; canonical URL paired with legacy key when only canonical URL is set. No environment secrets were read.

Impact: Misconfiguration can select obsolete identity authority or create mixed endpoint/key configuration; actual production env configuration NOT TESTED.

Reproduction: node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json

Remediation: Require a complete canonical URL/key pair; explicit opt-in bounded legacy compatibility only if still needed.

Acceptance test: Legacy-only and mixed pairs fail closed with 503; complete canonical pair succeeds without reading R1 values.

### CONTRACT-AI-001: OS AI proxy drops required organization context

CONFIRMED · HIGH · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: app/api/integrations/ai/conversation/route.ts:39-42.

Evidence: evidence/reproductions.json CONTRACT-AI-001: caller supplies x-basoul-organization-id but proxy omits it; AI tenant-context/index.ts requires it and returns canonical_organization_required. Existing OS contract test explicitly forbids organization_id text.

Impact: OS-to-AI conversation path rejects legitimate canonical tenant requests; direct AI callers are unaffected.

Reproduction: node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json

Remediation: Align shared header contract; validate active tenant selection and forward canonical organization context.

Acceptance test: OS proxy request with valid bearer and active organization reaches mocked/real local AI route successfully; forged tenant denied.

### DB-MIGRATIONS-001: Production application of requested migrations is unverified

BLOCKED · HIGH · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: supabase/migrations/20261025043233_project_files_organization_correlation.sql:5-6.

Evidence: evidence/supabase-migrations.json contains timeout; evidence/supabase-hibernation.json reports hibernation. Both migrations pass local isolated regression only.

Impact: Cannot certify production tenant correlation or invitation-owner guard.

Reproduction: Owner-approved future read-only metadata check of migration versions plus effective policy/function definitions; do not wake project in this audit.

Remediation: When access is authorized and naturally available, compare migration ledger and actual definitions against both reviewed files; no automatic application.

Acceptance test: Read-only evidence confirms versions 20261025043233 and 20261025043328 and exact effective policy/function logic.

### OS-CAD-003: Gateway response nested CAD schema is not validated

CONFIRMED · HIGH · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: app/api/architecture/cad/ingest/route.ts:25-28.

Evidence: evidence/reproductions.json OS-CAD-003: layers:[null], blocks:[123], malformed entity accepted with HTTP 200.

Impact: Malformed geometry reaches downstream renderers and analysis; parser compromise is not demonstrated.

Reproduction: node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json

Remediation: Validate nested entities, finite coordinates, counts, strings, discriminants and document bounds using a shared runtime schema.

Acceptance test: Reject malformed nested arrays and non-finite/out-of-bound geometry with 502; accept valid fixture.

### OS-GATEWAY-001: Python normalization service has no application authentication

POTENTIAL · HIGH · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: tools/cad-ingestion/server.py:34-38.

Evidence: POST endpoint accepts file/projectId/organizationId without header/token verification; caller sets CAD_GATEWAY_TOKEN, but server.py never checks it.

Impact: If network-reachable outside the trusted OS boundary, unauthenticated users can consume converter resources and assert arbitrary tenant labels; production network exposure was not verified.

Reproduction: Run gateway locally and submit valid CAD with no Authorization; review evidence/semgrep.json and source.

Remediation: Require service authentication before upload parsing plus private ingress and independent upload limits.

Acceptance test: Absent/invalid service token rejected before normalization; valid service token succeeds; production ingress documented.

### OS-SCENE-002: Scene persistence permits silent lost updates

CONFIRMED · HIGH · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: app/api/architecture/scene/route.ts:74-81.

Evidence: evidence/reproductions.json: expectedVersion is ignored; evidence/scene-postgres.log: two concurrent authenticated UPDATEs both commit, final editor B replaces A. Schema has no revision column.

Impact: Two editors can silently overwrite each other; database transactions alone do not enforce stale-write rejection.

Reproduction: node audit/2026-11-18/scene-postgres.mjs; node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json

Remediation: Add revision/ETag and atomic compare-and-swap through constrained RPC; return 409 on stale writes.

Acceptance test: Two requests with same revision yield exactly one success and one conflict, retaining both users ability to recover changes.

### RLS-INVITATION-001: NULL membership invitation-owner bypass fixed in canonical source

FIXED · HIGH · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: supabase/migrations/20261025043328_invitation_owner_null_guard.sql:21-21.

Evidence: Actual PostgreSQL regression reproduces old NULL-comparison behavior and denies outsider/viewer/member/admin/suspended/anonymous invitations after fix; owner path preserved.

Impact: Historical nonowner invitation/revocation risk; source fixed locally. Production status remains BLOCKED.

Reproduction: node scripts/test-project-files-rls.mjs from isolated canonical OS copy.

Remediation: Preserve IS DISTINCT FROM guard and owner-only semantics; compare production effective definitions.

Acceptance test: Synthetic nonowners fail with 42501, valid owner succeeds and revocation audit event remains.

### RLS-PROJECT-FILES-001: Project-file outer correlation gap fixed in canonical source

FIXED · HIGH · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: supabase/migrations/20261025043233_project_files_organization_correlation.sql:5-37.

Evidence: evidence/BASOUL-OS/postgres-rls.log reproduces original issue then passes synthetic insert/update/delete/read and storage boundaries after correction.

Impact: Historical policy could accept mismatched project/organization links; current source fix verified locally. Production status is BLOCKED under DB-MIGRATIONS-001.

Reproduction: node scripts/test-project-files-rls.mjs from isolated canonical OS copy.

Remediation: Retain qualified outer columns and regression; verify production metadata before declaring deployed fix.

Acceptance test: Local regression passes under authenticated role without BYPASSRLS and both applied production definitions match.

### AI-ENV-002: Canonical-only configuration silently selects mock memory

CONFIRMED · MEDIUM · HIGH

Repository: Yosseuf3/BASOUL-AI; commit: 0566689695f1290803a618618ecb8f215479b90b; source: packages/memory/server.ts:3-3.

Evidence: evidence/reproductions.json AI-ENV-002: complete canonical URL/key plus bearer yields durable=false and MockMemoryProvider; no createClient call.

Impact: Conversation tenant authority/storage can use canonical database while memory silently remains nondurable or uses legacy R1; actual production configuration was not read.

Reproduction: node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json

Remediation: Use one validated canonical configuration resolver across tenant authority, storage and memory; make mock mode explicit.

Acceptance test: Canonical-only configuration selects durable provider; incomplete configuration fails closed or clearly selects explicit mock mode; no silent legacy authority.

### MOBILE-STORE-001: Authenticated store release status was not available

NOT TESTED · MEDIUM · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: mobile/app.json:9-17.

Evidence: EAS records were read; latest listed iOS production build is ERRORED; successful iOS records are development-simulator profiles. Public Play lookups were inaccessible. No Play Console/App Store Connect session used.

Impact: No claim of Google Play or App Store availability, approval, signing, store receipt or rollout readiness is supported.

Reproduction: Review evidence/BASOUL-OS/eas-all.json and eas-ios.json; read authenticated store status when access is available.

Remediation: Obtain read-only store release/signing/track and submission evidence without triggering build/submission.

Acceptance test: Exact package/bundle, version/build, signing fingerprint, track/review status and deployed artifact hashes correlate to an audited commit.

### OS-CAD-001: CAD multipart parsing precedes credential validation

CONFIRMED · MEDIUM · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: app/api/architecture/cad/ingest/route.ts:37-49.

Evidence: evidence/reproductions.json OS-CAD-001: parse-body precedes authenticate for an invalid but nonempty bearer token.

Impact: Unauthenticated requests with token-shaped input can force multipart parsing before rejection; no production load test performed.

Reproduction: node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json

Remediation: Authenticate token and active organization membership before reading the body.

Acceptance test: Invalid nonempty bearer token returns 401 with formData never called.

### OS-CAD-002: CAD size limit is checked after full multipart materialization

CONFIRMED · MEDIUM · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: app/api/architecture/cad/ingest/route.ts:37-47.

Evidence: evidence/reproductions.json OS-CAD-002: 26,214,401-byte File is materialized before 413; no route streaming aggregate-body limit.

Impact: 25 MiB per-file check does not bound multipart overhead or memory consumed before the check; platform limits may mitigate.

Reproduction: node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json

Remediation: Enforce an aggregate streaming request limit before buffering; retain per-file and gateway limits.

Acceptance test: Oversize or chunked multipart aborts within a documented bound before full buffering and before gateway invocation.

### OS-CAD-004: Raw gateway error body is returned to callers

CONFIRMED · MEDIUM · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: app/api/architecture/cad/ingest/route.ts:83-84.

Evidence: evidence/reproductions.json OS-CAD-004: synthetic internal path and marker returned in detail.

Impact: Converter internals or future sensitive exception text can be exposed to an authorized caller; no real secret retrieved.

Reproduction: node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json

Remediation: Return a stable error code and correlation ID; redact internal detail in server-side diagnostics.

Acceptance test: Synthetic upstream path/token markers never appear in HTTP response.

### OS-SCENE-001: Invalid scene graph accepted and persisted

CONFIRMED · MEDIUM · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: app/api/architecture/scene/route.ts:15-18.

Evidence: evidence/reproductions.json and evidence/scene-postgres.log: cyclic/mismatched node and dangling root accepted; actual authenticated PostgreSQL insert succeeds.

Impact: Malformed graphs can persist, corrupt rendering or cause graph traversal failures.

Reproduction: node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json; node audit/2026-11-18/scene-postgres.mjs

Remediation: Validate graph schema, IDs, parent/child consistency, acyclicity, referential integrity and bounded size.

Acceptance test: Reject cycles/dangling IDs/invalid node shapes and oversized graphs; valid scenes remain round-trippable.

### QUALITY-COVERAGE-001: Accounting financial regressions mainly assert source text

CONFIRMED · MEDIUM · HIGH

Repository: Yosseuf3/BASOUL-Accounting; commit: 28820e1703613783f918b64dc4ce9015637ab7e8; source: tests/purchase-invoice-reversal-v204.test.mjs:8-9.

Evidence: evidence/BASOUL-Accounting/unit.log: 25 tests pass; source assertions check regex presence rather than executing posting or concurrency SQL.

Impact: Green unit tests do not demonstrate balanced posting, correct locks, credit-note atomicity or authorization behavior.

Reproduction: Inspect tests and run node --experimental-test-coverage --test tests/*.test.mjs in canonical copy.

Remediation: Add actual local PostgreSQL invariant and concurrent-session tests using a complete schema baseline.

Acceptance test: Exercise double posting, double reversal, payment/reversal races, closed periods, cross-tenant accounts, all-or-nothing journal/inventory/VAT side effects.

### DESIGN-AUTHORITY-001: Parallel token authorities require explicit consumer mapping

POTENTIAL · LOW · MEDIUM

Repository: Yosseuf3/BASOUL-Design-System; commit: c9dc700e62d8de87ce10b9afc9fb0e6b5b3022d1; source: BASOUL_VISUAL_BOUNDARY.md:40-40.

Evidence: Design System permits legacy gold mechanics compatibility; OS owns BASOUL brand adapter and YVL tokens. Different palettes alone are intentional, not a proven defect.

Impact: Undocumented direct use of legacy tokens can reintroduce visual drift; no approved artwork was changed.

Reproduction: Compare packages/tokens/src/tokens.json with OS design-system/yvl and product CSS imports.

Remediation: Publish versioned brand-versus-mechanics mapping and consumer parity tests; keep approved assets unchanged.

Acceptance test: Every production surface uses the approved BASOUL semantic adapter; compatibility palettes are explicitly scoped and snapshots preserve identity.

### HQ-REGISTRY-001: Operational registry lifecycle claims are stale

CONFIRMED · LOW · HIGH

Repository: Yosseuf3/yosseuf-hq; commit: d3050901985784a87d181bb638d210dc566d7db7; source: docs/operations/SUPABASE_PROJECT_REGISTRY.md:9-10.

Evidence: Registry says staging active/healthy; live list says INACTIVE. Backend list ACTIVE_HEALTHY conflicts with advisor hibernation.

Impact: Operations may rely on obsolete availability and rollback assumptions.

Reproduction: Compare registry with evidence/supabase-projects.json and supabase-hibernation.json.

Remediation: Record observed lifecycle with timestamps, conflicting signals and separate ownership of activation approval.

Acceptance test: Registry links current metadata evidence and never represents inaccessible environments as verified healthy.

### OS-SCENE-003: Null scene request body throws unhandled exception

CONFIRMED · LOW · HIGH

Repository: Yosseuf3/BASOUL-OS; commit: 9aaa8cc6e22be2dc6abc512dfb918099d457c615; source: app/api/architecture/scene/route.ts:62-63.

Evidence: evidence/reproductions.json OS-SCENE-003: JSON null causes property access throw.

Impact: Malformed client inputs produce server errors instead of bounded validation responses.

Reproduction: node audit/2026-11-18/reproduce.mjs; evidence/reproductions.json

Remediation: Catch JSON parsing and validate a non-null plain request object before accessing fields.

Acceptance test: null, array, primitive and malformed JSON return stable 400 without unhandled exception.

## Dependency and complexity evidence

- BASOUL-OS audit: COMPLETED; {"info":0,"low":0,"moderate":8,"high":0,"critical":0,"total":8}
- BASOUL-OS mobile-audit: COMPLETED; {"info":0,"low":0,"moderate":10,"high":0,"critical":0,"total":10}
- BASOUL-Accounting audit: BLOCKED; "No parseable advisory JSON; see log"
- BASOUL-Accounting mobile-audit: COMPLETED; {"info":0,"low":0,"moderate":8,"high":7,"critical":1,"total":16}
- BASOUL-AI audit: COMPLETED; {"info":0,"low":0,"moderate":7,"high":5,"critical":1,"total":13}
- BASOUL-Design-System audit: COMPLETED; {"info":0,"low":0,"moderate":3,"high":1,"critical":0,"total":4}
- yosseuf-hq audit: COMPLETED; {"info":0,"low":0,"moderate":8,"high":6,"critical":1,"total":15}
- YOSSEUF-R2-Research-Lab audit: COMPLETED; {"info":0,"low":1,"moderate":11,"high":17,"critical":2,"total":31}

Advisory rows retain upstream severity, affected node/version and GHSA links; duplicate transitive effects are not separate proven attack chains. Current dependency metadata can differ from historical passing CI. Highest measured function complexity includes Accounting DashboardPage (100), OS Home (75), architectural-analyze handler (69) and decision engine getExecutiveDecision (59). These are refactoring priorities, not exploit findings.

<!-- FINAL-AUDIT-OBSERVATIONS -->
## Final scope and secret-scanner verification

The independent pinned Gitleaks 8.24.3 scan completed over all 1,273 canonical tracked text files (3.81 MB), network disabled, using a template that emits only rule/path/line/description. Exit 1 reflected one candidate. Manual triage identified a documented Auth user UUID, not a credential; no secret value was printed or included in the report. Verified secret findings: 0 in this scan scope. Full Git history remains NOT TESTED. See evidence/gitleaks.json, gitleaks.log and gitleaks-triage.json.

The route, manifest and workflow inventories cover 21 app/api route files, 30 dependency manifests and 22 workflows. These counts are automated inventory, not proof of complete runtime verification. Evidence: api-route-matrix.json, dependency-manifests.json and workflow-matrix.json. Additional source review found AI memory provider ignores canonical-only configuration and silently selects a mock provider (AI-ENV-002), reproduced locally.

The committed Python gateway accepted a real local ASGI multipart POST without Authorization using a synthetic normalizer (evidence/gateway-reproduction.json); production ingress exposure remains unverified. No malformed-file parser acceptance is claimed from that stub.

Selected OS production and main API/auth source files are byte-identical by git diff: CAD ingest, scene persistence, AI proxy and authorized-workspace helper. Whole commits differ in 24 files. This strengthens production relevance of the selected code review but does not establish live configuration or exploitation (evidence/os-production-code-comparison.json).
