# Alpha privacy and Data Safety evidence — November 3, 2026

Status: factual audit PASS within the scopes below; final declarations/publication OWNER DECISION REQUIRED. Production HOLD. No deletion, customer-row export, invitation, provider-setting change or EAS build. Existing successful34 tests were not repeated. Fourth screenshot and independent deletion identity are deferred by owner and are not claimed as current Alpha blockers.

Latest owner decisions supersede the earlier scope/backup alternatives: **unified policy** approved; manual encrypted copies have an internal30-day target without automatic deletion/public guarantee. Inventory and ciphertext integrity checks completed in MANUAL_BACKUP_OPERATIONS_2026-11-03.md. Web AI uncertainty was reduced: ai.basoul.net live deployment matched to inspected source commit, OpenAI selected/healthy, conversation persistence and missing explicit store:false confirmed. See UNIFIED_PRIVACY_OWNER_REVIEW_2026-11-03.md.

After owner OpenAI login, the opened Personal organization shows **API input/output sharing enabled for all projects** and **per-call API logging**. Attribution to the drawing/Web API credentials is **not proven**; status remains OWNER VERIFICATION REQUIRED for BASOUL-specific settings. Do not interpret the UI as proof that any particular BASOUL file was trained on, or declare no sharing. No keys inspected/extracted and no settings changed. Earlier login-unavailable and Android-only-scope observations are historical.

## Confirmed flows, including hosted processing

| Flow | Evidence | Confirmed treatment / limits |
| --- | --- | --- |
| Authentication | mobile/src/config/supabase.ts; LoginScreen.tsx; mobileAuth.ts | Email/password to Supabase; account IDs, membership, tokens and session callbacks. AsyncStorage persistence/refresh. No app-specific password storage observed in examined code; this is not proof of encrypted local session storage. Sign-in only; no signup redirect in the inspected Android UI. |
| Database | mobile/src/services/workspace.ts; organizations services | Projects (including supplied client/location fields), tasks, notifications/read state, drawings, reviews/findings/geometry and comments; organization/user predicates. User-generated location fields are distinct from the requesting device's location. |
| Storage | uploadMobileDrawing/retryMobileDrawingAnalysis | User-selected PDF/images, filename/type/size and storage path containing user/project IDs go to architectural-drawings. Explicit cleanup removes objects separately from metadata. Not an atomic account-erasure service. |
| External analysis | Mobile invokes architectural-analyze-v2; live function inspected via MCP | **Deployed ACTIVE version10, verify_jwt=true**, retrieves selected bytes from Storage and sends base64 image/PDF content and filename to OpenAI /v1/responses, store:false. Three analysis requests run in parallel. Results/errors/geometry are stored back in workspace tables. Live default model differs from repository default; live code, not local assumption, establishes the transfer. No file submitted or function invoked by this audit. |
| Backend identity/region | live get_project/get_organization | okghyypmkymxvtsuvdvb, YOSSEUF Platform Backend, ACTIVE_HEALTHY, ap-northeast-1, organization Free plan. Region identifies the database project; not a guarantee that all Edge/CDN/provider processing stays in Japan. |
| Auth technical records | information_schema plus existence-only queries | auth.sessions has populated IP and user_agent. auth.audit_log_entries has an IP column but no nonempty values at inspection; absence there does not negate session/gateway capture. No IP, user-agent value, token or identity row exported. |
| Hosted telemetry | aggregated unified-log queries, rolling default24-hour window |92 edge gateway events,22 Auth,3 Auth audit,15 Postgres,11 PostgREST,72 pooler events. All92 gateway events had Android-like client markers and populated city/country, JA4 connection fingerprint and response timing fields. Counts only: no actual location, fingerprint, session/JWT field, URL query or user record retrieved. These markers are header-based attribution, not package/device attestation. This is positive evidence of hosted telemetry despite no standalone mobile Analytics SDK. |
| App-level reporting | source/init/dependency searches plus hosted evidence | No initialized Sentry/Firebase/PostHog/Amplitude/Segment or standalone app crash uploader found in the examined mobile paths. This is a bounded finding, **not no collection/no logs** and not a statement about OS/Play-controlled crash services. No client OpenTelemetry initialization found. Hosted diagnostics/access logs do exist. |
| Vercel hosting | live project/team MCP plus authenticated project UI | Verified yosseuf-os/prj_uHdvrknlDGmNyvHNu0dzWEOPzSkA/team_VBfclN55jUH4c2bOGLjHPQE2; live UI Hobby. Drains page says upgrade to create first drain; no configured drain shown. API drain list returned404, so UI was the supported fallback. Web Analytics shows Enable and **Demo Data**, not active real analytics. Do not count the displayed demo countries/events as real OS usage. No native-to-Vercel analytics call identified. Web/privacy resources still produce hosting access/operational processing. |
| Developer-data preference | Vercel General settings, read-only | Improve models with this project's data checked; UI scope is **code and chat data**. Not proof that production customer documents or mobile payloads train models. Setting was not changed; separate developer-data governance issue, not automatically an Android runtime data-sharing finding. |
| Web-only integrations | app/api/integrations/ai/conversation/route.ts | Web conversation proxies body and bearer to BASOUL_AI_URL/default ai.basoul.net. No corresponding Mobile conversation call found. Effective downstream Web providers not established; do not silently equate this with the verified drawing-analysis route or include unverified Web-only functionality as Android claims. |

## Actual retention and backups

- No general account/content TTL or coordinated account-erasure handler established by source/prior catalog inspection. Invitation validity and expired AI-memory state are not physical deletion schedules. Owner-approved purpose-based retention and90-day request-register review are operating criteria, not automatic jobs or a public SLA.
- Free plan confirmed through live organization API. Official Supabase docs describe paid daily backups and distinguish Storage objects from database backups; a paid7-day offer is not this project's configured backup service. Log access depends on plan/usage; do not present visible-query retention as proof of physical deletion of all provider copies.
- **Manual recovery copies actually exist**, correcting any inference that lack of managed backups means no backups: private recovery-20261026 contains encrypted database, role/catalog/manifest and Storage-object artifacts. Metadata backup-status.json identifies this exact project, RESTORE_VERIFIED, completed2026-10-26T16:59:12.733Z; restore-status.json PASS, completed2026-10-26T22:35:59.116Z, containerStopped=true. These are existing receipts, not a newly rerun restore. Ciphertext/key files were not opened/decrypted or modified. No expiration field appears in the inspected receipt schema; an adopted manual-copy retention schedule is still needed.
- OpenAI documentation distinguishes response-state settings from abuse-monitoring/safety retention and account-specific controls. Actual store:false is verified; Zero Data Retention, training opt-ins and complete upstream erasure are not. Published standard DPA supports on-behalf processing; it does not prove every configured opt-in. No numeric provider promise is inferred.

## Corrected proposed Data Safety types

The previous6-type draft is incomplete in light of positive hosted evidence. Add **Approximate location**, **Diagnostics**, and **Device or other IDs** (connection/client fingerprint, not a claim of IMEI/advertising-ID collection). City is IP-derived; no device-GPS collection was established. If fingerprint classification is reviewed differently, preserve its explicit privacy disclosure rather than omit the processing.

| Type | Collected | Required/optional | Purpose supported by evidence | Ephemeral |
| --- | --- | --- | --- | --- |
| Email address | Yes | Required for login | Account management, app functionality | No |
| User IDs | Yes | Required | Account management, app functionality, access/security | No |
| Photos | Yes | Optional selected uploads | App functionality/analysis | No |
| Files/documents | Yes | Optional selected uploads | App functionality/storage/analysis | No |
| Other user-generated content | Yes | Optional authoring | App functionality/workspace collaboration | No |
| App interactions | Yes | Required core authenticated interactions/read-state | App functionality; no advertising analytics inferred | No |
| Approximate location | Yes, inferred hosted city/country | Required with service requests | Fraud/security and technical operation | No |
| Diagnostics | Yes, timing/error records | Required hosted operation | Analytics in Google's performance-monitoring sense, app functionality | No |
| Device/other IDs | Yes, connection/client fingerprint | Required hosted request handling | Fraud/security and operation | No |

Scope note: optional user authoring does not mean a user can opt out of backend authentication/network logs. Free-form uploads can contain personal information; do not infer every possible sensitive category merely from arbitrary file contents. Account/password processing is explicitly disclosed in the policy even though Google supplies no separate password data-type checkbox.

## Sharing and deletion answers

Google excludes on-behalf service-provider processing from reportable sharing; Supabase/OpenAI standard DPAs provide supporting evidence for their respective roles. **Do not select a blanket No sharing solely from provider names.** Verify that the API account has no separate data-sharing/training use opted in, and keep Web-only unknown downstream transfers outside an Android-only declaration rather than claim their absence globally. Current drawing transfer is certain even where a reportable-sharing exemption applies. Owner asked for exact API Data sharing setting, never a key.

Collection Yes; transit encryption Yes for inspected hosted HTTPS paths; no end-to-end/local-at-rest guarantee. Existing34 supports external accounts, no in-app signup/redirect; reassess35 links after public page verification. The deletion-request question is optional for the current sign-in-only form. Leave it unanswered while fulfillment is unverified; never select automatic90-day erasure or a completed deletion service. Deferred testing is recorded as **NOT VERIFIED**, not falsely PASS and not an invented universal Google requirement for every sign-in-only app.

## Current action boundaries

1. Final proposed Android policy is in PRIVACY_FINAL_PROPOSED_AR_EN_2026-11-03.md. It covers the Android app and its shared backend/support flows; it does not purport to complete an unverified universal Web-AI policy. Owner review is required before publication. The public page remains a draft.
2. Actual choices remaining: approve public policy wording/scope; decide manual-backup retention/operating process; establish the effective API data-sharing setting for final transfer classification. Provider records are not guaranteed erased by a local account deletion.
3. After approval, publish only reviewed public pages and verify anonymous HTTPS, then build/validate35. No EAS build is justified before those dependencies pass. No replacement of34 yet.
4. Alpha remains controlled by Console prerequisites; Saudi Arabia/Egypt and17-address list preserved. No invitations, actual opt-in count invention or production-access request.

## Official sources reviewed

- https://support.google.com/googleplay/android-developer/answer/10787469 — type definitions, provider exemptions and closed-track scope.
- https://support.google.com/googleplay/android-developer/answer/10144311 — privacy/in-app policy requirements.
- https://support.google.com/googleplay/android-developer/answer/13327111 — account-creation and deletion applicability.
- https://supabase.com/docs/guides/observability/log-field-reference — network/log fields; schema alone is not proof of populated values.
- https://supabase.com/docs/guides/observability/logs — log-access/retention boundaries.
- https://supabase.com/docs/guides/platform/backups — plan/storage distinctions.
- https://supabase.com/legal/customer-resources/data-processing-addendum — standard processor terms.
- https://developers.openai.com/api/docs/guides/your-data and https://openai.com/policies/data-processing-addendum/ — endpoint controls versus provider/account retention.
- https://vercel.com/docs/logs/runtime — plan-specific log visibility, not a universal erasure guarantee.
