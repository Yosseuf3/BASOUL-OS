# Production deployment

The production release is the immutable `v1.0.0` tag. Deploy and roll back exact artifacts only.

## Release-candidate gate

Use Node 22.13+, run `npm ci`, `npm run check`, `npm run audit:production`, and the repository secret-pattern scan before promotion. Deploy the exact green commit through Vercel Git integration, verify its GitHub deployment status and `/api/health`, then publish the immutable prerelease tag. Roll back by promoting the last verified artifact; do not rebuild an old source tree with newer dependencies.

Operations APIs run on the Node.js runtime with private freshness caching and explicit degraded responses. Production rollout requires the full check, dependency audit, secret scan, health verification, rollback notes, and HQ registry update.

v0.7 uses the existing Next.js production application. CI gates production on lint, typecheck, contracts, build, dependency audit, and secret scan. Provider credentials remain server-only. Multimodal providers degrade to mocks or text-only behavior.

YOSSEUF R1 v0.5.0 has one production runtime: Next.js on Vercel using the Node.js runtime for route handlers. The operational agency endpoint is preview-only in production; enabling a write-capable plugin requires a later reviewed release and separate operational authorization.

## Build contract

- Install: `npm ci`
- Validate: `npm run check`
- Security: `npm run audit:production`
- Build output: native `.next` output consumed by Vercel's Next.js adapter
- Health: `GET /api/health`, dynamic and uncached

Do not set `output: "standalone"`; that output is for self-hosted containers, not the native Vercel runtime.

## Environment

Live OpenAI mode requires `R1_LLM_PROVIDER=openai`, `R1_LLM_FALLBACKS=mock`, `OPENAI_API_KEY`, and `R1_OPENAI_MODEL`. CI uses the deterministic mock provider and requires no credentials.

Durable memory is the v0.4 production backend. Configure `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` server-side, apply migrations in order, run Supabase security/performance advisors, and verify RLS with two authenticated test identities. The publishable key is not a privileged service key; authorization remains enforced by each user’s bearer token and database RLS. If configuration or authentication is absent, the runtime fails closed to deterministic non-durable mock behavior rather than silently sharing memory.

`VERCEL_TOKEN` and `R1_VERCEL_PROJECT_ID` are optional read-only diagnostics and are not required by the application runtime.

After each merge, require green GitHub CI, a successful Vercel production deployment for the same commit, HTTP 200 from `/api/health`, and a clean runtime error scan.
# v0.6 deployment

Production defaults to the deterministic mock vision provider and requires no new credential. Deploy only after the full check and dependency audit pass. Verify the Vision navigation, explicit upload/capture controls, observed/inferred evidence, clear action, and no-background-capture disclosure.
