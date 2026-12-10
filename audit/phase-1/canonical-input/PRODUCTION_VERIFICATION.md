# Production verification

Status: BLOCKED for live database ledger/effective SQL, AVAILABLE for selected management/deployment metadata. No customer records, runtime request payloads, secret stores, vault values or production environment values were retrieved.

Supabase management list again shows backend okghyypmkymxvtsuvdvb as ACTIVE_HEALTHY; staging and R1 are INACTIVE. The immutable baseline advisor response says backend is hibernated and will wake on a supported request. The management label does not override that explicit wake risk. **No database execution, migration-history request, advisor request or restore/reactivate call was issued in Phase 0.**

| Migration | Canonical source/local prior evidence | Ledger verification | Effective SQL verification |
| --- | --- | --- | --- |
| 20261025043233_project_files_organization_correlation.sql | Source fix retained; original focused PostgreSQL regression passed | BLOCKED | BLOCKED |
| 20261025043328_invitation_owner_null_guard.sql | Source fix retained; original owner/outsider/role tests passed | BLOCKED | BLOCKED |

Future closure requires naturally available authorized read-only metadata, both ledger versions/names and normalized effective project_files policy/function definitions plus ACLs. A ledger entry without effective SQL is insufficient, and effective SQL without ledger provenance is insufficient. This report does not authorize waking or applying either migration.

Vercel production deployment list and aliases were refreshed read-only for os.basoul.net, ai.basoul.net, accounting.basoul.net and yosseuf-hq.vercel.app. Source/lock blobs in 44 canonical groups match the observed deployment commit at the relevant path. The OS production commit differs from main, but relevant API/auth blobs match. Findings store production commit/deployment ID and source-blob match individually. This is deployed-code correlation, not proof of live runtime reachability or exploitability; gateway URL/auth/ingress configuration and database availability were not read or changed.

Confirmed runtime production-exposed findings under the strict definition: **0**. Deployed-source correlations: **44**. Serious public-runtime framework matches remain E1 priority despite that evidence gap. Tooling and isolated R2 matches are not counted as production runtime exposure.

Evidence: supabase-management-list.json, original ../2026-11-18/evidence/supabase-hibernation.json (inside packaged baseline bundle), *-alias.json, vercel-production-deployments.json, and per-finding production_exposure in FINDINGS_TRACEABILITY.json. Production mutation count: 0.

