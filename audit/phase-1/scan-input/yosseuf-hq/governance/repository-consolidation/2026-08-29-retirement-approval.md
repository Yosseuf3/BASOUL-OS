# BASOUL Repository Retirement Approval

Date: 2026-08-29
Authority: User / Repository Owner
Status: APPROVED — external mutation pending connector capability

## Explicitly approved actions

1. Archive GitHub repository `Yosseuf3/YOSSEUF-Platform`.
2. Archive GitHub repository `Yosseuf3/YOSSEUF-Program-Management`.
3. Delete the legacy Vercel project `yosseuf-platform` (`prj_FKeW0nTkU8hHJgqUG21QWgDSS7kt`).

## Preconditions already completed

- Developer Portal capability absorbed into BASOUL HQ under `/portal`.
- PMO current-state authority moved into BASOUL HQ.
- Historical PMO evidence preserved under HQ.
- Unique legacy AI Core evidence preserved under HQ.
- PR #20 merged into `main` as commit `f61326f13d1a73b3b0d8a3fa79822b898a915af3`.
- BASOUL HQ production deployment verified READY after merge.

## Execution limitation

The connected GitHub tool surface available in this session does not expose repository-settings mutation for the `archived` property. The connected Vercel tool surface does not expose project deletion, and no authenticated Vercel CLI/token is available in the execution environment. Therefore these approved external mutations cannot be truthfully marked complete from this session.

No substitute destructive action was attempted. No repository, deployment, domain, Supabase resource, production data, Auth/RLS policy, or external identifier was modified beyond the already merged HQ consolidation work.

## Target topology after external mutations

Active/operational repositories:
- `Yosseuf3/BASOUL-OS`
- `Yosseuf3/BASOUL-AI`
- `Yosseuf3/BASOUL-Accounting`
- `Yosseuf3/BASOUL-Design-System`
- `Yosseuf3/yosseuf-hq`
- `Yosseuf3/YOSSEUF-R2-Research-Lab` (isolated research)

Historical archives retained:
- `Yosseuf3/YOSSEUF-OS-V1`
- `Yosseuf3/yosseuf-ai-core`
- `Yosseuf3/YOSSEUF-Platform` (approved for archive)
- `Yosseuf3/YOSSEUF-Program-Management` (approved for archive)

Legacy Vercel project `yosseuf-platform` is approved for deletion.
