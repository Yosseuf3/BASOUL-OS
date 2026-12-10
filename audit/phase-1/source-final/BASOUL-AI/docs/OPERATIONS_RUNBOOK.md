# Operations runbook

Applies to YOSSEUF R1 v1.0.0 Production.

## Triage

Check the production URL, `/api/health`, the current deployment commit, CI result, and provider health in that order. Preserve privacy: record correlation IDs, timestamps, statuses, and digests only. Never record prompts, memory, files, images, credentials, or provider payloads.

## Degraded operation

Provider outage uses the configured fallback, normally mock for credential-free continuity. Database outage disables durable memory mutation and preserves conversation without claiming persistence. Network interruption and timeout use at most two bounded attempts. Partial connector failures return explicit partial results. Failed reversible actions invoke their declared undo and verify path. Cache incidents invalidate the affected key or deployment; do not clear unrelated user data.

## Escalation and rollback

Stop when ownership, privacy, or approval correctness is uncertain. Roll back by promoting the last verified Vercel deployment or reverting the release commit, then verify UI, health, conversation fallback, and memory isolation. Document impact, start/end time, affected boundary, recovery evidence, and follow-up without private content.
