# Support and feedback operation — BASOUL OS (free operation)

Last reviewed: 2026-12-21. Covers plan-to-95 stage C1 (official,
measured support channel) and the feedback evidence stages E/F require.
No UI change and no paid tooling: the published mailbox plus a
disciplined register is the system until volume proves otherwise.

## Channel — current truth

- Published support address: **`yosseuf.radwan@gmail.com`**, single
  source `lib/config/support.ts`, shown on `/welcome` FAQ/footer, the
  signup gate, web profile settings, and the Android account screen
  (mailto + FAQ link). Verified visible on the live landing
  2026-12-21.
- A domain mailbox (e.g. `support@basoul.net`) is **not** assumed to
  exist. Creating one and switching the constant is an owner decision;
  until then the Gmail address is the official channel and is described
  as such — never publish an address that has not been test-mailed.
- Play Store listing contact must match this address at production
  opening (owner/Play gate; not changed by this document).

## Operating targets (internal, not a public SLA)

| Priority | Examples | Acknowledge | Resolve/close loop |
|---|---|---|---|
| P1 | Cannot sign in, data wrong/missing, another org visible | Same day | Incident runbook; daily update to reporter |
| P2 | Core flow broken with workaround, export/deletion problem | 1 business day | Fix or dated plan within 5 business days |
| P3 | Question, cosmetic, feature request | 2 business days | Answer or honest decline; log the request |

These targets are measured from the register and reported weekly
(`MONITORING_AND_ALERTS.md`). They become a public commitment only by
explicit owner decision after the log shows ≥90% attainment — the
stage-E/F support threshold. Never publish a response time first and
hope to meet it.

## The register

One row per contact, created the day it arrives. The register itself
contains personal data (reporter email), so it lives **outside** this
repository — in the mailbox labels plus a private sheet/issue list the
owner controls. This repository holds only the template and monthly
aggregates (counts, attainment %, oldest-open age), never reporter
identities, message bodies, or screenshots with user data.

Fields:

```text
ID: SUP-YYYYMMDD-N     Received: <date time Asia/Riyadh>
Channel: <support mailbox | in-person/tester | Play review | other>
Reporter: <email — private register only>
Category: <sign-in | data | export | deletion | billing-free | bug |
           question | feature-request | push-request | security>
Priority: P1|P2|P3     Severity link: <INC-id if incident>
Summary: <one line, no personal data beyond the reporter field>
Acknowledged: <date time>   First-response hours: <computed>
Status: <open | waiting-reporter | fixed | workaround | declined | duplicate>
Resolution: <release/PR/runbook or reason>   Closed: <date>
Feedback value: <what it taught us; feature/push counting below>
```

Rules:

- **Never ask for a password or sign-in code**, and tell reporters not
  to send them (the landing FAQ already says this). If one arrives,
  delete it from the thread, warn the reporter, and log the event
  without the secret.
- A claim of cross-organization visibility is P1/SEV-1 until disproven
  (`INCIDENT_RUNBOOKS.md` Runbook D), whatever the reporter's tone.
- Duplicate reports link to the first ID; duplicates still count as
  demand evidence for feature requests (distinct reporters only).
- Closure requires telling the reporter the outcome. "Fixed silently"
  is not closed.
- Deletion/export requests are answered with the in-app flow first
  (profile settings; 30-day cancellable grace); manual handling is the
  exception and is logged with its reason.

## Feedback and feature-request counting

- Every feature request is logged with category and distinct-reporter
  count. **Push notifications** have a pre-agreed gate (PR #218
  design): build only at **≥3 documented requests from distinct real
  users**. The register is that documentation; tester politeness and
  owner ideas do not count. Current documented count at 2026-12-21:
  **0** — deferral remains honest, and its cost stays deducted from
  the mobile dimension until built.
- Monthly aggregate (committed to the evidence log): opened / closed /
  acknowledgement attainment % / P1 count / oldest open age / top
  three request categories with distinct-reporter counts.
- No documented tester feedback exists for the closed test to date;
  the production application discloses that honestly. This register is
  how that changes: from production opening, "no feedback" must mean
  "register empty", provable in one look.

## Test-mail proof (stage C1 closure)

- [ ] Send a test message to the published address from an external
      mailbox; record arrival and reply times in the evidence log.
- [ ] Confirm the address is identical in: landing, signup gate, web
      settings, Android account screen, legal pages — and, at
      production opening, the Play listing.
- [ ] First real (or test) row exists in the register with computed
      first-response hours.

Until the test mail is recorded, describe the channel as "published,
delivery unproven in this log" — the address is live on the site, but
stage C1 closes on evidence, not on presence.
