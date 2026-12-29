# Test coverage baseline — 2026-12-21

Measured against `main` at `0027f1e` before this change, as the documented
starting point for the deep-quality stage (plan-to-95, stage D1). This file
records what is actually measured today and, just as importantly, what is
not yet measurable — no coverage percentage is claimed until the tooling can
produce a non-vacuous one.

## Inventory (measured, not estimated)

| Metric | Before | After this change |
|---|---|---|
| Test files in `tests/*.test.mjs` | 67 | 68 |
| Files that execute real module code (`node:vm` + TypeScript transpile) | 9 | 10 |
| Files that are source-pattern (regex) guards only | 58 | 58 |
| CI enforcement | `npm test` is a required step in the Web quality job (`.github/workflows/quality.yml`) | unchanged — the new file is picked up by the existing `tests/*.test.mjs` glob |

The 9 pre-existing executing files: `account-trust`, `account-trust-behavior`,
`cad-health-route`, `cad-ingest-boundary`, `mobile-brand-identity`,
`mobile-logout`, `mobile-organization-context`,
`organization-policy-behavior`, `workspace-resource-ordering`.
This change adds `critical-paths-behavior` as the 10th.

## Critical-path status

| Path | Guard type | Evidence |
|---|---|---|
| Signup gate (invitation-only, no public sign-up) | regex guards | `tests/signup-geography.test.mjs` — no `supabase.auth.signUp`, no form/password, join-request mailto, public through the session gate |
| Root redirect (signed-out `/` → `/welcome`) | **executed behavior (new)** | `tests/critical-paths-behavior.test.mjs` runs the real `proxy.ts`: 307 to `/welcome` signed-out, session hint must be exactly `"1"` (empty/`0`/`true`/token-like values still redirect), signed-in and non-root paths pass through, matcher excludes `/welcome`, `/login`, `/signup` |
| Tenant organization header | **executed behavior (new)** | Same file runs the real `lib/organizations/context.ts`: only a well-formed UUID is accepted, whitespace trimmed, injection-shaped values rejected; proxy forwards the header and preserves/generates `x-yosseuf-request-id` |
| Account deletion / export | executed behavior | `tests/account-trust.test.mjs`, `tests/account-trust-behavior.test.mjs` |
| Organization policy / RBAC | executed behavior | `tests/organization-policy-behavior.test.mjs` |

Mutation check for the new tests (run locally 2026-12-21): changing the
redirect target in `proxy.ts` from `/welcome` to `/login` makes 2 of the 8
new tests fail; restoring it makes all 8 pass. The tests therefore fail when
the guarded behavior breaks, not merely when source text changes.

## Coverage tooling — honest status

`npm run test:coverage` now runs the suite under Node's built-in
`--experimental-test-coverage`. Today its report is **vacuous for application
code** and must not be quoted as a coverage percentage: the behavioral tests
execute TypeScript by transpiling it into a `node:vm` realm, which Node's
coverage instrumentation does not see, and the test files themselves are
excluded from the report. Running it against the new behavioral file alone
produces an empty file table with "all files 100%" — an artifact, not a
measurement.

To reach a real, enforceable number for critical paths (stage D1 target:
≥80% on critical paths, measured), the next step is to make the executed
modules instrumentable — e.g. import the TypeScript sources through Node's
type-stripping (Node ≥22.6) or a pre-compiled `lib/` output in tests instead
of the vm-transpile loader — then set `--test-coverage-lines` thresholds in
CI starting from the first non-vacuous baseline. Until then, the inventory
above plus per-path guard type is the baseline of record.

## What this change does not do

- No behavior or UI change; no production environment, migration, or Play
  involvement. The new tests stub `next/server` and run fully offline.
- No e2e browser run yet: login → dashboard against a safe test environment
  remains a stage D1 item, blocked on a non-production Supabase environment.
- Regex guards are not removed; they remain appropriate for approved
  invariants (brand assets, store copy, signup gate copy) and are counted
  separately above so the ratio is visible.
