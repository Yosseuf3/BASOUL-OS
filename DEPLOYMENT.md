# Deployment

## Production deployment is explicit — merging does not deploy

`vercel.json` sets `git.deploymentEnabled.main` to `false`. Merging a pull
request into `main` therefore does **not** publish anything to Production.
After a merge that must go live, deploy Production explicitly (for example
from the Vercel dashboard or CLI for the production project, targeting the
merged `main` commit), then verify live (below). A green merge alone is not
evidence that Production changed.

## Services

The Vercel project defines two services in `vercel.json`:

- `web` — the Next.js application (repository root). All incoming routes are
  rewritten to this service. It receives the `cad_gateway` service URL through
  the `CAD_GATEWAY_URL` binding.
- `cad_gateway` — the CAD ingestion container service
  (`tools/cad-ingestion`, `Dockerfile.vercel`).

Each service has its own ignore command (`scripts/vercel-ignore-build.mjs`
for `web`, `scripts/vercel-ignore-cad-build.mjs` for `cad_gateway`), so a
change may rebuild one service without the other. When a release touches
both, confirm both services deployed before calling the release live.

If a `cad_gateway` deployment is blocked because its container image
registry/storage is full, delete old, unused `cad_gateway` images first —
keeping the currently deployed image and the previous one needed for
rollback — then redeploy.

## Vercel steps

1. Merge the release commit into `main` after the full quality gate passes.
2. Confirm the GitHub Quality Gate is green for the exact merged head.
3. Explicitly deploy Production from the merged `main` commit (merging alone
   does not deploy; see above).
4. Configure `.env.example` variables for Preview and Production.
5. Use `npm run build` as the build command for `web`.
6. Verify the preview with automated accessibility and bundle-budget gates plus critical user journeys.
7. Confirm the application displays the version declared in `lib/config/app-info.ts`.

Preview uses **YOSSEUF Platform Staging** (`ogqdfucxwjutkpoahezn`).
Production uses **YOSSEUF Platform Backend** (`okghyypmkymxvtsuvdvb`).

## Live verification after deploying

After every Production deployment, verify the live site — not only the
deployment status:

- `https://os.basoul.net/welcome` loads and shows the current landing.
- `https://os.basoul.net/login` loads and the sign-in form renders.
- If the release touched `cad_gateway`, also confirm the CAD health route
  responds through the deployed `web` service.

## Required environment variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Optional server-only read-only gateway health endpoints:

- `YOSSEUF_AI_GATEWAY_URL`
- `YOSSEUF_DIGITAL_HUMAN_GATEWAY_URL`

## Rollback

Keep the previous successful Vercel deployment available. Roll back immediately for authentication failure, data-loss behavior, cross-organization data visibility, broken CRUD, or a blocking dashboard regression.

Database rollback is independent: do not apply the v4 organization workspace migration to Production until its Staging verification report is approved. The migration is additive and may be rolled back by removing `organization_workspaces` only when it contains no required data.
