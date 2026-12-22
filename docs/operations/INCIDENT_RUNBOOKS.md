# Incident runbooks — BASOUL OS (free operation)

Last reviewed: 2026-12-21. Scope: web (`os.basoul.net`) + Android closed
test. No paid service, no UI change, and no Play or production-migration
action is authorised by this document; those remain separate owner gates.

Companions: `MONITORING_AND_ALERTS.md`, `SUPPORT_AND_FEEDBACK_LOG.md`,
`BACKUP_AND_RESTORE.md`, `SENTRY_MONITORING.md`, `../../DEPLOYMENT.md`.

## Severity and clocks

| Severity | Meaning | First response target* | Update cadence |
|---|---|---|---|
| SEV-1 | Data loss, cross-organization visibility, auth bypass, or total outage for real users | Immediate on detection | Every 30 min until contained |
| SEV-2 | Login or a core flow broken for many users; backup or deletion purge failing | Same day | Every 2 hours |
| SEV-3 | Degraded/non-core breakage, single-user blocking issue with workaround | 1 business day | Daily |
| SEV-4 | Cosmetic, question, feature request | 2 business days | On closure |

\* Internal operating targets during free operation. They are **not** a
public SLA and must not be published in the product until the owner
approves a public commitment and the support log shows it is being met.

The 90-day free-operation clock (plan to 95, stages E/F) pauses on a
SEV-1 data-loss event or a total outage over 24 hours and restarts from
the proven fix date. Record that decision in the incident log; never
estimate it away.

## First 15 minutes (every incident)

1. **Timestamp and name it.** Open an entry in the incident log (template
   below) with detection time (Asia/Riyadh + UTC), detector (uptime
   alert, Sentry, backup workflow issue, user report), and a one-line
   symptom. Facts only; mark unknowns as unknown.
2. **Confirm from outside.** Check `https://os.basoul.net/welcome` and
   `https://os.basoul.net/login` from a network that is not the
   reporter's. A green deployment or CI run is not evidence the product
   works; a real signed-in check is required before declaring recovery
   for login/organization flows.
3. **Classify severity** from the table. If tenant isolation or data
   loss is even plausibly involved, treat as SEV-1 until disproven.
4. **Stop the bleeding before diagnosing deeply:** halt further deploys
   and merges to `main`; if the last deploy correlates, roll back first
   (Runbook C) and diagnose after.
5. **Preserve evidence.** Screenshot/log timestamps, Sentry issue IDs,
   Vercel deployment ID, GitHub Actions run URLs. Never paste secrets,
   DSNs, tokens, or user personal data into the log, chat, or issues.
6. **Tell affected users what is known** if impact is user-visible over
   30 minutes (template below). Say what is broken, what is not
   affected, and when the next update comes. Do not promise a fix time
   you do not control.

## Runbook A — Web down or erroring (Vercel)

Signals: uptime alert on `/welcome` or `/login`, 5xx in Sentry,
deployment failure.

1. Confirm both URLs from outside; note exact status/behaviour and
   whether `/welcome` (static-leaning) fails too — that separates edge/
   DNS trouble from app trouble.
2. Check the Vercel project: latest Production deployment state, its
   commit SHA, and whether `web` and `cad_gateway` both deployed
   (`DEPLOYMENT.md`). Merging to `main` does **not** deploy Production
   (`git.deploymentEnabled.main=false`); a missing deploy is a possible
   "fix not live" cause, not an outage cause.
3. If the newest deployment correlates with the failure, roll back to
   the previous successful Production deployment (Runbook C).
4. If no deployment correlates, check Vercel platform status and DNS
   resolution for `os.basoul.net` before changing anything. DNS changes
   are an owner/browser gate (registrar is passkey-only).
5. Recovery proof: `/welcome` and `/login` load from outside **and** a
   real sign-in reaches the correct organization. Record both.

## Runbook B — Supabase paused, auth, or database failure

Signals: login spins/fails while `/welcome` loads, Sentry server errors
mentioning Supabase/Postgres, backup workflow failure, project shown
paused. Known history: the production project was paused 2026-12-16–20
on the Free plan and resumed Healthy on 2026-12-20; Free projects pause
after inactivity, so this is a named, expected failure mode until the
owner revisits the Free/Pro decision (plan stage D4).

1. Confirm scope: landing up + login/data failing points here, not at
   Vercel.
2. Check the Supabase dashboard state for the production project
   (Healthy / paused / restoring). Resuming a paused project is an
   owner-approved browser action; do not create a replacement project
   or repoint environment variables as a shortcut.
3. **Never** apply a migration, run repair SQL, or restore a backup over
   production as a first step. Restore rehearsal is isolated-only
   (`BACKUP_AND_RESTORE.md`); any production data action needs explicit
   owner approval with the exact statement shown first.
4. If auth alone fails but data reads work for an existing session,
   record that distinction; it changes the diagnosis and the user
   message ("stay signed in; new sign-ins are affected").
5. Recovery proof: fresh sign-in with a real account, correct
   organization only, one core read (projects/tasks) succeeds. Then
   confirm the next scheduled encrypted backup succeeds — an outage
   that also silently kills backups is SEV-2 until proven otherwise.

## Runbook C — Bad deploy / regression rollback

Rollback triggers (from `DEPLOYMENT.md`): authentication failure,
data-loss behaviour, cross-organization visibility, broken CRUD, or a
blocking dashboard regression.

1. Roll back Production to the previous successful deployment first;
   investigate on the rolled-back state.
2. Verify live as in Runbook A step 5. A rollback is not done until the
   live site proves it.
3. Fix forward only through a PR with green required checks; never
   merge on red, and never redeploy the same broken commit hoping for a
   different result.
4. Mobile regressions cannot be rolled back the same way: halt any
   rollout promotion (owner/Play gate), ship a fix with a higher
   versionCode, and say so plainly to affected testers. This document
   does not authorise Play actions.

## Runbook D — Suspected tenant-isolation or data-exposure event (SEV-1)

1. Contain first: if a deploy introduced it, roll back immediately
   (Runbook C). If containment needs taking the app offline, that is an
   owner decision — escalate at once with the evidence, do not wait for
   a routine check-in.
2. Preserve evidence without spreading it: record timestamps, affected
   organization IDs (not user personal data), and the exact flow. Do
   not reproduce with real user data; use test accounts.
3. Determine scope before any user communication beyond a holding
   message: which organizations, which data classes, read or write,
   since when (correlate deploy and Sentry timestamps).
4. No silent fixes: the postmortem must state root cause, scope, and
   the regression test added. The invariant is absolute — an
   organization not linked to the signed-in account must never be shown
   to that account.
5. Owner decides user notification content/timing; prepare the draft
   (template below) with facts only.

## Runbook E — Backup or restore-drill failure

Signals: GitHub issue "Supabase backup FAILED …" / "Restore drill
FAILED …" from the existing workflows (daily 05:15 Asia/Riyadh backup;
monthly drill), or a missing daily archive in the private backup repo.

1. Open the failed Actions run; record the failing step. Do not rerun
   blindly more than once — a second identical failure is diagnostic
   information, not bad luck.
2. Check in order: Supabase project Healthy (Runbook B), secrets still
   present by **name only** (never read or print values), private
   backup repo reachable, archive size/hash sane versus previous days.
3. A missed day is SEV-2, not SEV-1, while the previous verified backup
   and the last successful restore drill stand. Two consecutive missed
   days, or a failed drill, escalates: recovery capability is unproven
   until a drill passes again.
4. The account-deletion purge runs at the end of the same backup job,
   after the archive is pushed. A backup failure therefore also delays
   due deletions; they retry next day. Record any deletion delay in
   the support log if a user is affected; never run the purge manually
   without owner approval.
5. Closure proof: a successful scheduled (not only manual) run plus,
   after any method change, a passing isolated restore drill with
   counts recorded (tables / auth users / storage objects).

## Runbook F — Sentry spike or mobile crash surge

1. Identify: new issue vs regression vs volume spike; web vs Android;
   release/build (e.g. 4.0.0 (36)); first-seen time versus last deploy.
2. Apply the thresholds in `MONITORING_AND_ALERTS.md`. A single new
   low-frequency issue is triage, not an incident; a crash affecting
   sign-in or a core flow is SEV-2 minimum.
3. Check privacy while you are there: events must carry no user object,
   cookies, Authorization header, body, or query string
   (`SENTRY_MONITORING.md`). If they do, that is a SEV-2 privacy defect
   even if the underlying bug is minor.
4. Do not "fix" noise by deleting issues or widening ignore rules
   without recording why; alert tuning changes are logged with date
   and reason in `MONITORING_AND_ALERTS.md`.

## Runbook G — Support or security report from a user

1. Log it the same day in the support register
   (`SUPPORT_AND_FEEDBACK_LOG.md`), acknowledge from the published
   mailbox, and never ask for a password or sign-in code.
2. A report claiming another organization's data is visible is
   Runbook D until disproven, however unlikely it sounds.
3. Reproduce with test accounts only. Close the loop with the reporter:
   fixed (with release), workaround, or honest decline with reason.

## User communication templates

Holding (Arabic, adapt facts only):

> نرصد حالياً مشكلة في [تسجيل الدخول/الوصول إلى مساحة العمل] بدأت نحو
> [الوقت]. بياناتك لم تتأثر بحسب ما نعرفه حتى الآن. نعمل على الإصلاح
> وسنحدّثك بحلول [وقت التحديث التالي]. لا حاجة لأي إجراء منك، ولا
> ترسل كلمة المرور أو رمز الدخول لأي أحد.

Recovery:

> عادت الخدمة للعمل منذ [الوقت]، وتأكدنا بتسجيل دخول فعلي. إن واجهت
> أي مشكلة متبقية راسلنا على بريد الدعم من بريد حسابك.

English equivalents keep the same three facts: what is affected, what
is known about data, when the next update comes. No fix-time promises,
no blame, no internal tooling names.

## Incident log template

```text
ID: INC-YYYYMMDD-N        Severity: SEV-_
Detected: <date time Asia/Riyadh / UTC>  Detector: <uptime|Sentry|backup|user>
Symptom: <one line, facts only>
Impact: <who/what affected; who/what provably not>
Timeline: <time — action/observation> (append, never rewrite)
Containment: <rollback/resume/none + time>
Recovery proof: <outside check + real sign-in result + time>
Root cause: <or "unknown — follow-up owner/date">
Clock effect: <90-day count unaffected | paused | restarted from date>
Follow-ups: <action, owner, date>   Postmortem due: <date if SEV-1/2>
```

## Drills

- **Monthly tabletop (30 min):** rotate Runbooks A–G. Walk the first
  15 minutes and the recovery proof out loud; record date, scenario,
  participants, gaps found, and follow-ups in
  `OPERATIONS_EVIDENCE.md`. A tabletop is labelled tabletop — it never
  counts as a live incident or as uptime evidence.
- **Monthly restore drill:** already scheduled in GitHub Actions;
  record its result counts in the evidence log.
- **Alert test:** after any monitoring change, trigger one controlled
  test alert (see `MONITORING_AND_ALERTS.md`) and record delivery time.
  Never test by breaking production.

## Postmortem (SEV-1/2, within 3 business days)

Blameless, one page: timeline, impact, root cause, why detection took
as long as it did, what contained it, and dated follow-ups with owners.
Link it from the incident log entry. An incident without follow-ups
closed or explicitly accepted by the owner is not closed.
