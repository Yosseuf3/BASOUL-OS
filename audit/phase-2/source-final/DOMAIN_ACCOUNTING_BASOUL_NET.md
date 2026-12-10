# BASOUL Accounting Production Domain

Canonical production origin: `https://accounting.basoul.net`

Required production auth routes:
- `https://accounting.basoul.net/auth/callback`
- `https://accounting.basoul.net/team/accept`

Invitation email redirects use this canonical origin. Vercel must attach the custom domain to the `basoul-accounting` production project and Supabase Auth must allow this callback origin.
