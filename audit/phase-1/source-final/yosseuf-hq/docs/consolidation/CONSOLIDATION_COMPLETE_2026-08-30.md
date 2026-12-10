# BASOUL Repository Consolidation — Complete

Date: 2026-08-30
Status: COMPLETE
Authority: BASOUL HQ / Engineering Council

## Final current topology

The BASOUL ecosystem now operates with six current repositories:

1. `Yosseuf3/BASOUL-OS` — canonical BASOUL OS product and tenant/identity authority.
2. `Yosseuf3/BASOUL-AI` — AI-domain runtime and evidence authority.
3. `Yosseuf3/BASOUL-Accounting` — accounting-domain and ledger authority.
4. `Yosseuf3/BASOUL-Design-System` — YVL mechanics/design-system foundation.
5. `Yosseuf3/yosseuf-hq` — canonical ecosystem governance, PMO, registry, roadmap, risk, release and engineering portal authority.
6. `Yosseuf3/YOSSEUF-R2-Research-Lab` — isolated experimental research repository; not production.

## Retired repositories

The following repositories are retained only as archived historical evidence and have no current product or governance authority:

- `Yosseuf3/YOSSEUF-Platform` — archived. Its useful engineering portal capability was absorbed into BASOUL HQ `/portal`.
- `Yosseuf3/YOSSEUF-Program-Management` — archived. Current PMO authority and execution state moved into BASOUL HQ; historical baseline is preserved under `pmo/history/2026-08-02/`.
- `Yosseuf3/YOSSEUF-OS-V1` — archived historical lineage.
- `Yosseuf3/yosseuf-ai-core` — archived historical lineage. Unique reusable material was preserved under `docs/legacy/ai-core/`.

## Vercel retirement

Legacy Vercel project:

- Project ID: `prj_FKeW0nTkU8hHJgqUG21QWgDSS7kt`
- Project name: `yosseuf-platform`
- Final state: DELETED
- Verification: subsequent project lookup returned `404 Not Found`.

BASOUL HQ was not deleted or modified as part of the legacy Vercel retirement. The HQ project remained available and its production deployment was verified `READY` after cleanup.

## Safety boundaries preserved

This consolidation did not merge accounting or AI bounded contexts into BASOUL OS, did not rename repositories, did not delete GitHub historical repositories, and did not modify Supabase, RLS, Auth security, databases, production data, domains, signing identifiers or external product identifiers.

Repository naming modernization remains a separate future identifier-migration decision.

## Closure

Repository consolidation is closed at:

- 10 repositories in verified historical inventory.
- 6 current active/isolated repositories.
- 4 archived historical repositories.
- 0 sunset repositories pending.
- 1 retired legacy Vercel Platform project deleted.

BASOUL HQ is the canonical source of truth for ecosystem governance and PMO state.
