import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const runbooks = read("docs/operations/INCIDENT_RUNBOOKS.md");
const monitoring = read("docs/operations/MONITORING_AND_ALERTS.md");
const support = read("docs/operations/SUPPORT_AND_FEEDBACK_LOG.md");
const evidence = read("docs/operations/OPERATIONS_EVIDENCE.md");
const sentry = read("docs/operations/SENTRY_MONITORING.md");
const backup = read("docs/operations/BACKUP_AND_RESTORE.md");

test("incident runbooks cover the named failure modes and recovery proof", () => {
  for (const heading of [
    "Runbook A",
    "Runbook B",
    "Runbook C",
    "Runbook D",
    "Runbook E",
    "Runbook F",
    "Runbook G",
  ]) {
    assert.match(runbooks, new RegExp(heading));
  }
  // Recovery is proven by a real sign-in, never by a green deploy alone.
  assert.match(runbooks, /real signed-in check/);
  assert.match(runbooks, /restore a backup over\s+production as a first step/);
  // Internal targets must not be presented as a public SLA.
  assert.match(runbooks, /not\*\* a\s+public SLA/);
});

test("monitoring spec is honest about what is not configured yet", () => {
  assert.match(monitoring, /External uptime monitoring \| \*\*Not yet configured\*\*/);
  assert.match(monitoring, /Sentry alert rules \| \*\*Not yet verified configured\*\*/);
  for (const url of [
    "https://os.basoul.net/welcome",
    "https://os.basoul.net/login",
    "https://legal.basoul.net/privacy/",
  ]) {
    assert.ok(monitoring.includes(url), `missing monitor target ${url}`);
  }
  // Sentry thresholds are explicit numbers, not vibes.
  assert.match(monitoring, /≥10 events in 1 hour/);
  assert.match(monitoring, /≥25 error events in 1 hour/);
  // No new workflow is promised through the connector that rejects it.
  assert.match(monitoring, /rejected \(403, known limitation\)/);
});

test("support operation matches the published mailbox and push gate", () => {
  const constant = read("lib/config/support.ts");
  const email = constant.match(/SUPPORT_EMAIL = "([^"]+)"/)[1];
  assert.ok(support.includes(email), "support doc must name the published mailbox");
  assert.match(support, /Never ask for a password or sign-in code/);
  assert.match(support, /≥3 documented requests from distinct real\s+users/);
  assert.match(support, /Current documented count at 2026-12-21:\s+\*\*0\*\*/);
  // The register with personal data stays outside the repository.
  assert.match(support, /lives \*\*outside\*\* this\s+repository/);
});

test("evidence log records proof and gaps without inflating either", () => {
  assert.match(evidence, /restore drill \*\*passed\*\*: 19 tables, 4 auth users, 6 storage objects/);
  assert.match(evidence, /Type: \*\*tabletop\*\*/);
  assert.match(evidence, /not uptime\s+evidence/);
  assert.match(evidence, /90-day free-operation clock\s+Not started/);
});

test("sentry and backup docs describe the implemented reality", () => {
  assert.doesNotMatch(sentry, /integrated but dormant/);
  assert.match(sentry, /active and verified/);
  assert.match(sentry, /build 4\.0\.0 \(36\)/);
  assert.doesNotMatch(backup, /decision pending/);
  assert.match(backup, /Daily encrypted backup is live/);
  assert.match(backup, /2026-12-21 drill \*\*passed\*\*/);
});
