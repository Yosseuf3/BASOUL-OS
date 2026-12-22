# Operations evidence log — BASOUL OS

Last reviewed: 2026-12-21. One dated line per fact; aggregates only —
no personal data, no secrets, no DSNs/tokens. This log is the evidence
base for plan-to-95 stages C/D and the 90-day free-operation count
(stages E/F). A gap is recorded as a gap.

Index of the operations set:

- `INCIDENT_RUNBOOKS.md` — severity, first 15 minutes, Runbooks A–G,
  templates, drills, postmortems.
- `MONITORING_AND_ALERTS.md` — uptime + Sentry alert specification,
  weekly/monthly review, setup checklist.
- `SUPPORT_AND_FEEDBACK_LOG.md` — channel, internal targets, register
  template, feedback/push-request counting.
- `BACKUP_AND_RESTORE.md`, `SENTRY_MONITORING.md`,
  `ACCOUNT_TRUST_SUPPORT.md`, `PUSH_NOTIFICATIONS_DESIGN_J3.md`,
  `../../DEPLOYMENT.md`.

## Known evidence at 2026-12-21 (from prior verified records)

| Date (Asia/Riyadh) | Fact | Source |
|---|---|---|
| 2026-12-16–20 | Production Supabase project paused (Free plan); resumed Healthy 2026-12-20, signups disabled and re-verified | Owner-approved browser work |
| 2026-12-19 | Landing live at `os.basoul.net/welcome`, visually approved; Search Console verified, sitemap success | Deployment + Search Console |
| 2026-12-20 | First daily encrypted backup to private repo verified; owner decision: stay on Supabase Free with external backup instead of R2/Pro | Backup workflow run |
| 2026-12-21 | Isolated restore drill **passed**: 19 tables, 4 auth users, 6 storage objects | Restore-drill run |
| 2026-12-21 | Android 4.0.0 (36) published to Closed Alpha (100%); no AD_ID permission; Sentry source maps uploaded; Production still inactive, 12 testers opted in (day 8 of 14) | Play Console + EAS |
| 2026-12-21 | Trust layer live: in-app export/deletion, deletion migration applied to Production, daily purge after backup, safe test `PURGE_OK executed=0`, no account deleted | PRs #219–#221 + live verification |
| 2026-12-21 | Sentry verified and cleaned; privacy page names Sentry; Data safety invitation-only text submitted alone for review | Sentry + Play Console |
| 2026-12-21 | CodeQL default setup: first scan 0 alerts; Dependabot enabled, safe security PRs merged (#224–#228), `main` at `0027f1e` deployed READY | GitHub + Vercel |
| 2026-12-21 evening | Spot check: `/welcome` and `/login` fetched successfully; support address `yosseuf.radwan@gmail.com` visible in landing FAQ; simulated preview still labelled as simulation | Direct fetch |

## Tabletop drill record

### 2026-12-21 — Runbook B (Supabase paused) + A/C boundaries

Type: **tabletop** (walk-through, no production touched, not uptime
evidence). Scenario: morning report "landing opens, sign-in spins";
uptime monitor (hypothetical) green on `/welcome`, green on `/login`
HTML, Sentry server errors rising.

Walk-through findings:

1. Detection gap confirmed: with no external uptime monitor and Sentry
   alert rules unverified, this failure is currently detected by a
   user or not at all. Closing the `MONITORING_AND_ALERTS.md` setup
   checklist is the single highest-value operations action.
2. `/login` returning 200 while auth is down proves the three-legged
   evidence rule: uptime alone would call this "available" while real
   users cannot sign in. Weekly review must read Sentry alongside
   uptime, and recovery proof is a real sign-in, never a status code.
3. Correct first moves per runbook: no deploy/merge, no migration, no
   restore-over-production; check Supabase project state; resume is an
   owner browser action; user message distinguishes "stay signed in"
   from "new sign-ins affected" only if that distinction is verified.
4. Backup interaction: a paused project also fails the 05:15 backup
   and delays due deletion purges — the failure issue is a second
   detector, provided GitHub notifications reach the owner (unverified;
   on the setup checklist).
5. Stale-doc risk found and fixed in the same change: the Sentry doc
   still said "integrated but dormant" and the backup doc still framed
   the implemented encrypted backup as a pending option. Runbooks that
   contradict reality are worse than none.

Follow-ups: owner provider choice + account (browser); Sentry alert
rules + test delivery; GitHub notification verification; support
test-mail. Owners/dates to be set by the owner; until then stage D3
remains open.

## Weekly review lines

| Week of | Uptime % (landing/login) | Sentry new/regressed | Backup 7/7? | Support opened/closed, ack % | High vuln >14d? |
|---|---|---|---|---|---|
| 2026-12-21 | not yet monitored | baseline not recorded | daily running; drill passed | register not yet started; push requests 0 | none known |

## Monthly aggregates

| Month | Availability (exported) | Incidents by severity | Restore drill | Support ack attainment | Top requests (distinct reporters) |
|---|---|---|---|---|---|
| 2026-12 | partial month, no external monitor yet | backend pause 16–20 Dec (pre-production) | passed 2026-12-21 | not yet measured | none documented |

## 90-day free-operation clock

Not started. It starts only when Production is open **and** real users
outside the owner/original-tester circle are actively using the
product (plan stage E). Record the start date and the pre-declared
activity/retention thresholds here before day one; thresholds are
never moved mid-period to fit results.
