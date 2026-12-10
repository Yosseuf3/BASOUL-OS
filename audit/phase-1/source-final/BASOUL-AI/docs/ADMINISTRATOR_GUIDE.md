# Administrator guide

This guide is final for YOSSEUF R1 v1.0.0 Production.

Deploy R1 with Node 22.13 or newer. Configure provider selection and secrets in the hosting environment only; CI defaults to the mock provider. Use least-privilege Supabase credentials and retain row-level security. Never expose provider or database secrets through `NEXT_PUBLIC_` variables.

Before promotion, run `npm ci`, `npm run check`, and `npm run audit:production`. Confirm `/api/health` returns `status: ok`, `featureFreeze: true`, and `version: v1.0.0`. Review deployment logs for errors without enabling content-bearing logs. Connector access stays read-only and external writes stay preview-only.

Operational owners must review dependency alerts, availability, response latency, fallback frequency, and failed approvals. Rotate a compromised credential in its provider, replace the hosting secret, redeploy, and verify health. Do not copy secrets into issues, chat, screenshots, source files, or audit events.
