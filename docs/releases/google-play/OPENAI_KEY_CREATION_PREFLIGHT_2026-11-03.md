# OpenAI dedicated key creation preflight — 2026-11-03

Production HOLD. No key created, secret written, production switch, API request, or billing change in this preflight.

| Check | Status | Evidence / limit |
| --- | --- | --- |
| Intended target | PASS | Personal org-FG9HTAqq52RvZ5p5GYWTFiDX / BASOUL OS proj_8fmckiNFmDxM9x9BNZTLfA9j; project header and Limits URL inspected. Picker selection has not returned confirmed opaque target metadata yet; do not infer it from the open widget. |
| Optional improvement sharing | PASS for new project | Saved selected-project allowlist includes Default project and YOSSEUF R1 only; BASOUL OS excluded; prior reload verification recorded. Existing production key not attributed to this project. |
| Least API permission | Determined, not granted/tested | Inspected live v10 sends inline image/PDF data to POST /v1/responses with store:false. Minimum candidate is Restricted: Responses create/write only; all unrelated endpoints None. No Files API upload/list, Models enumeration, fine-tuning, vector stores, organization administration or project management required by inspected request path. Actual permission granularity and model access must be verified before issuance/use; do not assert a tested scope string. |
| Connector creation controls | BLOCKED | create_encrypted_openai_api_key contract accepts name, org/project, expiry and public JWK, but no permission/service-account control. It does not establish restricted scope at creation. Do not create with unverified broad defaults. |
| Direct secure secret store | BLOCKED | Available documented local provisioning helper decrypts into a confirmed env file; destination confirmation is env-file-specific. No direct vault-write capability was found in available key-connector contracts. Encrypted connector output alone is transport protection, not proof of a secure destination. No plaintext env file, clipboard copy, credential value or temporary decrypted file used. |
| Isolated testing | Prepared / NOT EXECUTED | Synthetic PNG and manifest from Phase 1 exist. A separate authorized isolated backend/identity and vault-to-process access are still required. Current production OPENAI_API_KEY will remain untouched. No real user file or reviewer identity may be used. |
| Project spend controls | Verified availability / not configured | BASOUL OS Limits shows No spend limit set and Set a spend limit to enable spend alerts. Rate limits inherited from organization unless overridden. Modal includes Monthly spend limit and Enforce a hard limit. Opened read-only then dismissed; no amount entered or saved. |
| API call logging | Verified | Organization Data controls > Data retention: Enabled per call; UI states Responses logged by default and store=false disables logging. No ZDR/MAM approval evidenced. Audit logging not enabled by this task. |

## Retention, separate from improvement sharing

Official data-controls documentation distinguishes abuse-monitoring retention from application-state storage. Default abuse logs can retain content for up to 30 days, with documented legal/safety exceptions. Responses storage is enabled by default; inspected drawing requests explicitly use store:false. This does not establish Zero Data Retention. Image/file safety review exceptions apply. No universal 30-day erasure promise should be published. Current account-specific ZDR/MAM entitlement is not verified. Web BASOUL AI behavior remains a separate boundary.

Sources fetched 2026-11-03:
- https://developers.openai.com/api/docs/guides/your-data
- https://developers.openai.com/api/docs/guides/rbac
- https://developers.openai.com/api/docs/guides/spend-limits
- https://developers.openai.com/api/docs/guides/terraform/rate-limits-and-spend

## Monitoring and budget recommendation

Use project-filtered Usage for requests, token use and spend; grant monitoring access separately from the service credential. Current official docs and actual UI support project hard spend limits as well as notification-only alerts. This corrects any older blanket statement that project controls are only soft budgets. Hard limits can return 429 and are not instantaneous, so slight overshoot is possible. Do not set organization-wide controls. Recommend an owner-approved small project-only trial budget with hard enforcement and earlier spend alerts, plus bounded requests/concurrency/max output tokens. No numeric budget was authorized or configured. Test the safe error path for a reached cap. No new usage costs incurred here.

## Required owner intervention

Before key issuance, designate an approved secure vault and a supported direct secret-write route that avoids plaintext files/output. Recommended fallback if no connector can write directly: owner-controlled restricted-key issuance and direct storage in their existing secure password/secret manager, with only non-secret key ID, project ID and verified permission metadata returned. This is a proposed handoff, not instructions to expose a key here. Do not press Create in a flow that cannot demonstrate the target, restricted permissions and safe storage. No new credential or production secret switch is authorized by selecting a storage option alone.

Private evidence:
- E:\Codex\Backups\BASOUL-OS\play-launch-20261028\openai-key-preflight-spend-options-20261103.png
- E:\Codex\Backups\BASOUL-OS\play-launch-20261028\openai-key-preflight-retention-20261103.png

No application code changed; no regression suites repeated for documentation/read-only checks. No Accounting modification, commit or push.
