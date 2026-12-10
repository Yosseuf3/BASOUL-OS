# Supabase Secrets linkage preflight — 2026-11-03

READ-ONLY inspection. No OpenAI key created, no secret added/updated/deleted, no function deployed, no staging restoration, no production database access or data change. Production HOLD.

## Verified target and inventory

| Check | Status | Evidence |
| --- | --- | --- |
| BASOUL OS production identity/access | PASS (read) | get_project: okghyypmkymxvtsuvdvb, YOSSEUF Platform Backend, org pwvbbycjmcappllkueiy, ap-northeast-1, ACTIVE_HEALTHY |
| Existing secret preserved | PASS | Metadata-only secrets list: 9 records; OPENAI_API_KEY exists; values were not inspected or printed; raw output not saved |
| Proposed name available | PASS at inspection | OPENAI_API_KEY_NEXT absent; BASOUL_OS_ARCH_OPENAI_API_KEY also absent. Recheck immediately before any future write; never overwrite a collision |
| New named secret supported | PASS (documented capability) | Supabase Dashboard / CLI / POST /v1/projects/{ref}/secrets support adding named secrets; actual write permission is UNVERIFIED because this task forbids a write probe |
| Existing staging identity | PASS (read) | ogqdfucxwjutkpoahezn, YOSSEUF Platform Staging, same org/region; status INACTIVE |
| Hosted isolated test now | BLOCKED | Existing staging inactive. No staging resume, test identity provisioning, code deployment, API call or fixture upload performed |
| Automatic direct key-to-secret bridge | BLOCKED / not verified | Supabase connector offers no secret-write tool. OpenAI encrypted-key connector has no direct Supabase destination. Documented local helper writes env files; CLI accepts argv NAME=VALUE or env-file, with no documented secret-stdin flag in installed help |
| Restricted key creation | Supported in Platform generally; automated path BLOCKED | Inspected creation connector has no permissions parameter. Do not assume restricted defaults. Platform permission controls can be used to restrict a key before any request; this account-specific issuance/restriction flow has not been executed |

Supabase Secrets here means Edge Function environment secrets, not SQL Vault. Secrets become available immediately to the project's functions without redeployment. Consequently a temporary name provides selection separation, NOT a per-function access boundary. Adding OPENAI_API_KEY_NEXT in production is itself a production secret configuration change and requires separate explicit authorization even if the old name is untouched. No proof is claimed that all deployed functions ignore an arbitrary new name; bounded repo search found no runtime NEXT/dedicated-selector implementation.

## Proposed safe execution method — not executed

Preferred target for the first hosted test: verified isolated non-production Supabase environment after owner authorization to restore/prepare it. Do not store the test key in production merely to work around inactive staging. Retain the existing production OPENAI_API_KEY unchanged and do not revoke it.

1. Reconfirm OpenAI target Personal / org-FG9HTAqq52RvZ5p5GYWTFiDX / BASOUL OS / proj_8fmckiNFmDxM9x9BNZTLfA9j, sharing exclusion, unused secret name, staging identity and write authorization.
2. Enforce the minimum candidate permission: Responses create/write, unrelated endpoints None; verify effective permissions before usage. Inspected live function sends inline file/image data to POST /v1/responses, so Files management and organization administration are not justified. No broad default key may be used for testing.
3. Do not use shell argv NAME=VALUE, env files, clipboard automation, SQL literal insertion, model-visible connector arguments containing plaintext, or debug logging for transfer. A supported secure route must keep the value inside a trusted process or owner-controlled secret-entry UI and deliver it directly over verified HTTPS to Supabase Secrets. Existing connector contracts do NOT yet demonstrate such an end-to-end route.
4. Candidate automated route for independent review: receive only encrypted key transport, decrypt entirely in transient process memory, authenticate to the supported Management API without printing its access credential, and POST one new secret. Do not persist plaintext or credentials, log HTTP bodies/headers, output raw error responses, or disable certificate validation. A custom bridge is not implemented or approved by this read-only check; credential access, permission restriction, error redaction and destination assertions need review before issuance. Prefer owner-controlled secure entry if these guarantees cannot be demonstrated.
5. After future approved transfer, verify only name/non-secret metadata, then test a pinned copy of live v10 in isolation under normal auth/RLS with the prepared synthetic fixture. Preserve store:false; assert result schema, same-tenant access, unauthorized/cross-tenant denial, error redaction and bounded usage. Do not switch or redeploy the production function. Repository engine differs from live; avoid deploying the older implementation.

## Rollback and failure containment

Before production cutover, failure means stop isolated test traffic; the live function and old credential remain unchanged, so production rollback is unnecessary. Preserve diagnostic metadata without request secrets. Any removal of a new hosted secret or revocation of the new provider key requires its own authorized cleanup; do not automatically delete anything. On a future separately approved production cutover, retain the legacy secret and pinned live artifact; an explicit selector can return to legacy without recovering its value. That fallback returns to unknown legacy privacy provenance and therefore does not resolve the privacy release gate. No selector exists yet.

## Exact remaining prerequisites

- Approved direct secret-transfer mechanism or owner-operated secure entry, with restricted effective key permissions verified before use.
- Separate authorization to restore/prepare the INACTIVE non-production target and its synthetic test identity, including any cost review.
- Separate authorization for any future production secret addition or function/selector change. Selecting Supabase as a preferred destination does not authorize that write now.

No further owner decision is requested in this read-only phase. Recommendation: keep key creation paused, establish a verified secure transfer route and an available isolated backend, then authorize those exact operations together. Existing production key and Accounting remain untouched.

## Sources and scope

Fetched current official Supabase docs using search_docs and reviewed changelog index. Relevant TLS deprecation affects project HTTP API old CBC clients, not Management API; no TLS weakening or client/config change was required.

- https://supabase.com/docs/guides/functions/secrets
- https://supabase.com/docs/reference/api/v1-bulk-create-secrets
- https://supabase.com/docs/reference/api/v1-list-all-secrets
- https://supabase.com/changelog/cbc-tls-ciphers-deprecated
- https://developers.openai.com/api/docs/guides/rbac

Installed CLI help for secrets set/list inspected. No write/dry-run claim or live isolation PASS inferred from read access. No regression tests repeated because no application code changed.
