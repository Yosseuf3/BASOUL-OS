# Supabase Consolidation Runbook

## Decision

R1 uses the existing `Yosseuf's Project` Supabase project as the unified YOSSEUF Platform Backend. The former `YOSSEUF R1` project remains active, unchanged, and dedicated to rollback. R1 keeps its `r1_` database namespace; no existing OS table, function, policy, storage object, authentication identity, or Edge Function is replaced.

The target had no organization or membership model. The migration therefore adds narrowly scoped `r1_organizations` and `r1_organization_memberships` tables instead of changing production OS tables. Every R1 data row carries both `organization_id` and `user_id`. Access requires the JWT subject to equal `user_id` and an active membership in the same organization. Missing or unknown organization context denies access.

## Frozen evidence

Captured 2026-08-04 12:05:58 UTC before target changes:

- Source: four R1 tables, zero rows; zero Auth users; zero Storage objects.
- Target: 6 Auth users; 3 Storage objects; 16 existing public OS tables.
- Target counts: clients 1, projects 2, project_files 1, architectural_drawings 2, architectural_reviews 15, architectural_analysis_runs 15, architectural_plan_elements 1, architectural_review_findings 38; all other existing public tables 0.
- Target public-schema fingerprint: `8e198a3dd5093b6954a10f075023c07c`.
- Target Edge Functions `architectural-analyze` and `architectural-analyze-v2` remain untouched.

The source audit also found `r1_consolidate_memories` referring to pre-v0.4 names `kind` and `deleted_at`. The target migration retains the RPC signature and corrects it to `domain` and `soft_deleted_at`.

## Provisioning and application configuration

The cutover seed creates one generated `YOSSEUF Platform` organization and provisions every existing Platform identity as an active default member. Future identities must be provisioned by an administrator or trusted server; membership mutation is intentionally unavailable to browser clients. One active default membership is allowed per user. The current server adapter derives the organization from the authenticated user's default active membership.

Set `R1_SUPABASE_URL` and `R1_SUPABASE_PUBLISHABLE_KEY` only in the deployment environment. The publishable key is non-privileged; the user's bearer token and RLS enforce access. `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` remain temporary compatibility aliases. Keep source credentials only under `R1_ROLLBACK_SUPABASE_*`; the runtime never reads them. Never expose a service-role key.

## Validation and cutover

1. Record source and target row counts, storage counts, functions, policies, grants, extensions, and migrations.
2. Run repository lint, typecheck, tests, build, dependency audit, and secret scan.
3. Apply `202608040001_r1_unified_platform.sql` to the target with the migration API.
4. Run database security and performance advisors. Resolve R1 findings.
5. In a rolled-back transaction, prove same-user/same-organization CRUD succeeds, cross-user and cross-organization reads return zero, cross-tenant writes fail, audit update/delete fail, and unknown organization context fails closed.
6. Recheck every pre-existing target table count and schema fingerprint (excluding the new `r1_` namespace).
7. Point preview deployment to the target, deploy, and verify health and memory fallback/auth behavior.
8. Point production to the target, redeploy, verify application health, then confirm the source R1 tables remain at zero.

## Rollback

The database change is additive. Application rollback is an environment switch back to `R1_ROLLBACK_SUPABASE_URL` and `R1_ROLLBACK_SUPABASE_PUBLISHABLE_KEY`, followed by a redeploy. Do not drop target R1 objects during incident response. Because the source was empty at cutover, no data copy or reverse synchronization is required. If post-cutover target writes exist, export them before any rollback decision.

Keep the old project active for at least 72 hours after verified production cutover; seven days is preferred. Pausing, renaming, or deleting either project requires a separate reviewed decision after that window. Project display-name consolidation is deferred until verification is complete.
