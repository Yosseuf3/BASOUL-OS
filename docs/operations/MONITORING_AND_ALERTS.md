# Monitoring and alerts — BASOUL OS (free operation)

Last reviewed: 2026-12-21. Purpose: prove availability and error
behaviour during the 90 days of free operation (plan to 95, stage D3)
without paid services and without claiming coverage that does not exist.

## Current state — honest baseline (2026-12-21)

| Signal | State | Evidence |
|---|---|---|
| Sentry (web + Android) | Integrated and verified; build 4.0.0 (36) shipped with source maps uploaded | `SENTRY_MONITORING.md`; privacy page names Sentry |
| Sentry alert rules | **Not yet verified configured** — thresholds below are the spec to apply and test | No alert-delivery record exists yet |
| External uptime monitoring | **Not yet configured** — spec below; needs owner account decision | No monitor exists at review date |
| Daily encrypted backup | Running (05:15 Asia/Riyadh), failure opens a GitHub issue | `.github/workflows/supabase-backup.yml` |
| Monthly restore drill | Scheduled; isolated drill passed 2026-12-21 (19 tables, 4 auth users, 6 storage objects) | `.github/workflows/restore-drill.yml`, evidence log |
| Account-deletion purge | Runs after the daily backup; safe test run `PURGE_OK executed=0` | `ACCOUNT_TRUST_SUPPORT.md` |
| Live spot check | `/welcome` and `/login` fetched successfully 2026-12-21 evening (Asia/Riyadh); support address visible on `/welcome` | Evidence log |

Until the two "not yet" rows are closed with a delivered test alert,
operations evidence must describe monitoring as **partial**. A written
spec is not monitoring.

## External uptime monitoring — specification

Targets (all public, no credentials, no personal data):

| Monitor | URL | Expect | Keyword (optional) |
|---|---|---|---|
| Landing | `https://os.basoul.net/welcome` | HTTP 200 | `BASOUL OS` |
| Sign-in | `https://os.basoul.net/login` | HTTP 200 | `تسجيل الدخول` |
| Root | `https://os.basoul.net/` | 200 or redirect to `/welcome` or `/login` — record the actual behaviour at setup and alert on change | — |
| Legal/privacy | `https://legal.basoul.net/privacy/` | HTTP 200 | — |

Settings: check every 5 minutes (free-tier interval), alert only after
the provider's confirmation re-check fails (no single-probe pages),
notify the owner's email on down **and** on recovery, keep at least
90 days of history (export monthly if the free tier retains less).
Response-time warnings are informational only; availability alerts are
the paging signal.

### Provider choice (owner decision, no card)

Checked 2026-12-21 against vendor pages:

- **UptimeRobot Free** — 50 monitors, 5-minute checks, email/app
  alerts, no credit card. Fits the four targets above with room to
  spare. Limitation: checks originate from one region on Free, so a
  regional network fault can look like an outage; the runbook's
  outside-confirmation step covers this.
  <https://uptimerobot.com/free-uptime-monitoring/>
- **Better Stack Free** — 10 monitors, 3-minute checks, email/Slack
  alerts; labelled for personal projects. Also fits; fewer monitors,
  faster interval.

Recommendation: UptimeRobot Free (commercial use is not in question,
monitor headroom, keyword checks included). Creating the account and
any sign-in are owner/browser actions; this document authorises no
account creation and no paid upgrade. If a provider ever demands a
payment method for the free tier, stop and bring the alternative —
that is a standing owner rule.

### What uptime monitoring cannot prove

A 200 on `/login` does not prove sign-in works, and neither monitor
sees tenant isolation. Availability evidence for the 90-day count is
therefore three-legged: uptime history + Sentry error/crash rates +
the incident log. Any leg missing is reported as missing.

## Sentry alert thresholds — specification

Apply in the BASOUL OS Sentry project (separate from every other
product), environment = production, notify owner email. Tune only with
a dated entry in the change log below; never silence by deletion.

| Alert | Condition | Throttle | Maps to |
|---|---|---|---|
| New issue | A new issue is created | 30 min per issue | Triage same day |
| Regression | A resolved issue regresses/escalates | 30 min | SEV-3 minimum |
| Frequency | One issue ≥10 events in 1 hour | 1 hour | SEV-3; SEV-2 if sign-in/core flow |
| Volume | ≥25 error events in 1 hour across the project | 1 hour | SEV-2 investigation |
| Mobile crash | New fatal/crash issue in a production Android build | 30 min | SEV-3; SEV-2 if on launch/sign-in |

Rationale: at closed-test/free-operation volume, absolute counts beat
percentages; 10/hour from one issue is already user-visible pain, and
25/hour project-wide means something systemic. Revisit after the first
month of real data and after production opening; record the change and
the data behind it. Crash-free session rate is reviewed weekly against
the ≥99.5% stage-E/F threshold — it is a review metric, not a page,
until session volume makes it statistically meaningful.

Privacy invariant while configuring: `sendDefaultPii` off, no user
object/cookies/Authorization/body/query string in events
(`SENTRY_MONITORING.md`). An alert rule must never widen data capture.

## Existing workflow alerts (already live)

- Backup failure → GitHub issue titled `Supabase backup FAILED <date>`.
- Restore-drill failure → GitHub issue titled `Restore drill FAILED <date>`.
- These depend on GitHub issue notifications reaching the owner; verify
  notification delivery once (watch the repo / notification settings)
  and record the date in the evidence log. An alert nobody receives is
  not an alert.

### Why no new GitHub Actions workflow for uptime

Adding a workflow file through the GitHub connector used for this work
is rejected (403, known limitation), and a scheduled workflow would be
a weaker monitor anyway: it shares fate with GitHub, runs at coarse
intervals, and its failure mode is silence. The alternative is the
external provider above (true outside-in checks) plus the existing
backup/drill failure issues. If the owner later adds a workflow file
manually, it may supplement — never replace — external monitoring, and
it must alert on its own failure.

## Weekly operations review (15 minutes, same weekday)

Record one dated line per week in `OPERATIONS_EVIDENCE.md`:

1. Uptime % per monitor and any down minutes (from provider history,
   not memory).
2. Sentry: new issues, regressions, crash-free rate, top issue by
   users/events, anything un-triaged older than 7 days.
3. Backup: 7/7 daily successes or the failure issues and their closure.
4. Support: opened/acknowledged/closed counts and oldest open item
   (from `SUPPORT_AND_FEEDBACK_LOG.md` register).
5. Dependabot/CodeQL: any high-severity alert older than 14 days is a
   stage-D2 breach — name it.

## Monthly

- Export/screenshot uptime history before free-tier retention expires;
  file the numbers in the evidence log (a month with no export is a
  gap, reported as a gap).
- Confirm restore-drill result counts; run the tabletop drill
  (`INCIDENT_RUNBOOKS.md`).
- Re-check free-tier terms of the monitoring provider; a terms change
  that introduces a card or cost is an owner decision, not an upgrade
  to click through.

## Setup checklist (closes stage D3 monitoring)

- [ ] Owner chooses provider; account created by owner (browser).
- [ ] Four monitors created exactly as specified; root behaviour
      recorded.
- [ ] Controlled test alert delivered to owner email and timed
      (pause a monitor or use the provider's test notification —
      never break production to test).
- [ ] Sentry five alert rules created as specified; one test event in
      a non-production environment proves delivery and privacy
      scrubbing.
- [ ] GitHub issue-notification delivery verified.
- [ ] First weekly review line recorded.

## Change log

| Date | Change | Reason / data |
|---|---|---|
| 2026-12-21 | Spec written; thresholds set for closed-test volume | Baseline above; no alert-delivery evidence yet |
