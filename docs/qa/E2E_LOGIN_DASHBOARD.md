# E2E: login → dashboard (safe local environment)

`tests/e2e-login-dashboard.test.mjs` exercises the full sign-in flow that
ends at the dashboard (`/`), running in the normal `npm test` suite and CI.

## Why not staging or production

- Production data must never be used by tests, and no real credentials may
  live in the repository.
- The Supabase staging project is paused under the Free-plan active-project
  limit, so a hosted test backend is not currently available.

## What is real

- The app's own modules, transpiled and executed: `lib/supabase.ts`
  (client creation and the `basoul.session` hint-cookie sync),
  `lib/organizations/onboarding.ts` + `administration.ts`
  (`resolveOrganizationAccess()` — the call `app/onboarding/page.tsx`
  makes before sending a member to `/`), and `proxy.ts` (the root gate
  that redirects signed-out visitors to `/welcome`).
- The real `@supabase/supabase-js` client, speaking HTTP.
- The exact auth call `app/login/page.tsx` makes:
  `supabase.auth.signInWithPassword({ email, password })`.

## What is simulated — and the honest limits

A local HTTP server in the test emulates the Supabase wire protocol
(GoTrue password grant / user / logout, PostgREST
`organization_memberships`, and the `organization-admin` Edge Function)
with synthetic users. Membership rows are scoped to the caller, mirroring
the RLS rule that an account only ever sees its own organizations.

This proves: credential acceptance/rejection, session establishment,
hint-cookie set/clear, the root gate opening and closing, member →
dashboard resolution, no-organization → onboarding, and tenant isolation
at the query layer (another user resolves only their own organization).

This does **not** prove: production RLS policies themselves, the real
`organization-admin` function, email confirmation, or browser rendering
of the login/dashboard pages. Those still need either the staging project
resumed (then point this suite at it with a synthetic test user) or a
manual reviewer-account sign-in before the production application.

## Fixtures

The anon key and passwords in the test are synthetic values for the local
server only; they grant access to nothing outside the test process.
