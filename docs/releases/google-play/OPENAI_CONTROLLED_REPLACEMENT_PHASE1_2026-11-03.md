# OPENAI CONTROLLED REPLACEMENT — PHASE 1

Date: 2026-11-03. Partial execution; Production HOLD. This report supersedes the plan-only project-creation status in earlier reports. No production credential switch is authorized or performed.

## Verified results

| Gate | Result | Evidence |
| --- | --- | --- |
| Dedicated project | PASS | BASOUL OS, proj_8fmckiNFmDxM9x9BNZTLfA9j; created once and verified after reload |
| Organization | PASS | Personal, org-FG9HTAqq52RvZ5p5GYWTFiDX |
| Residency | Observed | Global; no special residency claim |
| Project-only sharing opt-out | OWNER APPROVAL REQUIRED | Project General has no verified separate sharing override; Organization > Data controls > Sharing reports API data sharing Enabled for all projects |
| Feedback / eval sharing | Verified unchanged | Both Disabled |
| Dedicated key / permissions | BLOCKED | Not created; no permissions granted, no non-secret key ID exists yet |
| Secure key storage | NOT TESTED | Direct secure secret-store route must be verified before creation; plaintext environment-file storage is not authorized |
| Synthetic fixture | PASS, local only | Deterministic PNG, 1200 x 900, 69011 bytes; no customer data |
| Hosted synthetic analysis | NOT TESTED | No key issued, upload or API request performed |

## Exact approval boundary

The available organization Sharing UI offers Disabled, Enabled for all projects, or Enabled for selected projects. No independent project-level opt-out was verified in the inspected project settings. No sharing selection or Save was performed.

Proposed narrow transition, NOT executed:

| Scope | Current | Proposed |
| --- | --- | --- |
| Organization API input/output sharing | All projects | Selected-project allowlist |
| Default project (proj_DLEnoWNqeKy41XbFxVOPZLCb) | Enabled | Remains enabled |
| YOSSEUF R1 (proj_fCVd6ahnEix79GQgMvaedrSO) | Enabled | Remains enabled |
| BASOUL OS | Inherits enabled | Excluded / disabled |
| Future projects | Inherit enabled automatically | Not included automatically |

Re-enumerate current projects before any approved change. Preserve effective settings for every other existing project. The change affects organization configuration and future-project inheritance, so it requires separate owner approval under Phase 1 restrictions. Opt-out does not mean no processing or Zero Data Retention. The existing unknown production key is not attributed to this new project.

## Private evidence and fixture

Evidence directory: E:\Codex\Backups\BASOUL-OS\play-launch-20261028

- openai-basoul-os-project-created-20261103.png
- openai-basoul-os-project-settings-20261103.png
- openai-phase1-sharing-block-20261103.png
- openai-controlled-phase1-20261103\fixture-manifest.json
- openai-controlled-phase1-20261103\synthetic-floorplan.png

PNG SHA-256: 2bc30b5e4e9aa11c7f3f679c5bc96ad074effff075682dfa2077bbb874e6ba33.

The fixture is geometric SVG rendered locally to PNG, not an AI-generated customer document or a store screenshot. The originally proposed PDF fixture was not created. Hosted testing remains gated by verified privacy, secure key storage and an authorized isolated backend/test identity. Future tests must use normal authentication/RLS and verify result schema, tenant ownership, unauthorized/cross-tenant denial and safe credential selection/rollback. Do not use customer files or the reviewer identity.

## Cost, monitoring and subsequent switch

No API calls or test traffic were generated; project UI showed $0.00 spend at inspection. No paid plan or budget configuration was changed. Future analysis uses three requests per run in the inspected live function; cost requires current model pricing, token usage and an approved bounded test budget. Excluding this project from sharing may remove complimentary-token eligibility for it. Monitoring must use this project-specific Usage view; budget alerts must not be represented as hard spending caps without verification.

The existing controlled replacement plan remains the future cutover/rollback design: preserve OPENAI_API_KEY, provision a separate dedicated secret only after independent authorization, and test explicit legacy/dedicated selection against the pinned live function before production. No secret, selector, function, RLS, database, signing, Accounting or production deployment was changed here. Web BASOUL AI credential provenance remains separate. No Build 35, Alpha activation, policy publication, Data Safety submission, commit or push occurred in this phase.

## Decision required

Approve or reject changing only the API input/output sharing mode of Personal from all projects to selected projects, retaining every other existing project's current enabled state and excluding BASOUL OS; accept that future projects will not opt in automatically. Recommendation: approve this narrow allowlist transition after re-enumeration. Key creation remains conditional on verified privacy and a secure least-privilege provisioning route. Production stays HOLD.

## Approved scoped transition — execution attempt 2026-11-03

Owner explicitly approved the selected-project organization transition, preserving other existing projects and excluding BASOUL OS, including the changed future-project inheritance. Authorization is recorded; it does not need to be requested again for the same scope.

Execution status: BLOCKED by browser-control connection failure before any configuration change. Chrome inventory was available, but binding the existing OpenAI tab and creating a fresh controllable tab failed with a timeoutMs bridge error. A browser runtime reset and fresh connection did not restore tab control. Native window inspection returned the existing Sharing page, but navigation produced no verified page change; no settings selection or Save was attempted. A current complete project enumeration and persisted settings verification therefore could not be performed. Last verified configuration remains all-project sharing; no new key was created, and no production secret changed.

Required intervention: reconnect the ChatGPT/Codex browser extension to this chat in the Chrome window with the authenticated OpenAI tab, then resume. After reconnecting, re-enumerate current projects, apply the already-approved exact allowlist, reload and verify preservation/exclusion, then evaluate secure least-privilege key provisioning. No additional policy approval is needed for the already-approved scope. Do not assume the setting changed from the owner's approval alone. Production HOLD.

## Scoped sharing applied and persisted — 2026-11-03

Supersedes the earlier browser blocker and sharing-approval pending status. Following explicit owner approval, the browser native UI fallback succeeded. Full project list after clearing Active filter contained exactly Default project, YOSSEUF R1 and BASOUL OS. Before change, API input/output sharing was All projects. Saved Selected projects with only Default project (proj_DLEnoWNqeKy41XbFxVOPZLCb) and YOSSEUF R1 (proj_fCVd6ahnEix79GQgMvaedrSO). BASOUL OS (proj_8fmckiNFmDxM9x9BNZTLfA9j) was excluded. Reloaded the page and verified the same persisted list; feedback and eval/fine-tuning sharing remained Disabled. PASS for the new project's optional improvement-sharing opt-out. Future projects are not assumed automatically included.

Private proof: E:\Codex\Backups\BASOUL-OS\play-launch-20261028\openai-scoped-sharing-saved-20261103.png.

No API key created at this checkpoint. Secure target picker is the next step, not proof of creation or least-privilege permissions. Plaintext env-file writes remain unauthorized; confirm direct secure storage before credential issuance. Existing production key provenance remains unknown and unchanged. This new-project setting does not establish current production or Web BASOUL AI no-sharing behavior. No ZDR claim, hosted test, Production secret switch, Build 35 or policy publication. Production HOLD.

## Key creation preflight checkpoint

See OPENAI_KEY_CREATION_PREFLIGHT_2026-11-03.md. Dedicated-project sharing exclusion remains verified. Key issuance stopped before creation: connector has no explicit restricted-permission parameter and its documented local helper writes an env file; a direct secure vault destination is not verified. Project currently has no spend limit, while its UI supports optional hard enforcement; older soft-budget-only generalizations are superseded. API logging is Enabled per call, store:false is used in drawing requests, and no ZDR entitlement is established. Production HOLD.

## Read-only Supabase destination assessment — 2026-11-03

See SUPABASE_SECRET_LINKAGE_PREFLIGHT_2026-11-03.md. Correct OS project ACTIVE_HEALTHY, 9 secret metadata records, OPENAI_API_KEY present and OPENAI_API_KEY_NEXT absent. No secret values inspected/output and no writes. Existing staging ogqdfucxwjutkpoahezn is INACTIVE. New-name storage is documented but write permission and direct safe transfer are unverified. Edge Function secrets are project-wide; a new name is not a per-function sandbox. No key creation or production mutation authorized in this inspection. Production HOLD.
