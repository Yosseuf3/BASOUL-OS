# Historical accounting integrity diagnostics

Run `npm run test:accounting-db:historical` with Node 22 and Docker Desktop.
The command explicitly requires `--historical`. It creates its own network-isolated,
resource-bounded PostgreSQL container, publishes no ports, uses only synthetic
financial records and stops that container afterward. It never accepts a database
URL or hosted project identifier. Containers and synthetic data are retained for
review; no existing database/container is deleted or reset.

The fixture is an exact committed 2026-08-24 schema capture, not a current
production attestation. `historical/PROVENANCE.json` identifies the original
commit, blob and hashes; startup verifies the SQL hashes. The prelude is copied
from the same historical rehearsal and supplies test-only Auth emulation. No
replacement accounting function is invented. Later canonical migrations are
applied in filename order after the capture date. Their hashes are recorded.

`routine-acls.sql` is a deterministic projection of the captured metadata's
57 unique routine identities and 219 EXECUTE grants. The historical SQL renderer
omitted these revocations/grants, leaving broader PostgreSQL default permissions.
The derived fixture restores the captured ACLs before later migrations; it does
not assert that the captured ACLs are current production state. Its metadata
source hash and derived hash are recorded in `PROVENANCE.json`.

The two Phase 2 forward migrations narrow authorization only: inactive canonical
members cannot invoke financial capabilities, and direct allocations must target
invoices in the payment's organization. They refuse unexpected pre-existing
function/policy definitions and do not rewrite historical migrations or records.
Same-tenant direct insert and update boundaries are tested.

The runner records SQL, exits, assertions and concurrent-session observations.
The default output is `.accounting-test-evidence/`; optionally use
`--output <local-directory>`. Tests deliberately exit nonzero for unresolved
historical-model failures. At Phase 2 review, 37 of 39 checks pass; direct
allocation/reversal concurrency and period closure serialization fail. The
inactive-membership and cross-tenant allocation failures reproduce before the
guards and pass afterward. These results do not establish production exposure.

Five competing posting/payment/reversal schedules serialize as expected; the
direct-allocation schedule does not. Barriers observe PostgreSQL `PgSleep` and
`Lock` waits rather than assuming request timing. PostgreSQL roles used for
authorization checks are neither superusers nor BYPASSRLS roles. Administrative
connections only initialize synthetic fixtures and inspect results.

Canonical migrations alone do not reconstruct the missing accounting core.
Obtain reviewed authoritative current schema/function/ACL metadata before
promoting any historical definition or repairing unversioned financial behavior.
