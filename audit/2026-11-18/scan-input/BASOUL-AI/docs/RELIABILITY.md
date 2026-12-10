# Reliability

Budgets: brief 3 s, registry 2.5 s, repository status 1.5 s, release analysis 2 s, dashboard 1.2 s, connector timeout 5 s, partial recovery 1 s, freshness 1 hour, two retries, circuit open after three failures. Requests support cancellation, bounded retries, stale-while-revalidate, partial results, and fallback states.

The release-candidate matrix certifies provider outage, database outage, network interruption, partial failure, timeout, retry, rollback, recovery, cache invalidation, and degraded mode. No scenario permits data loss, fabricated persistence, hidden external writes, or unlimited retry. The executable matrix is `packages/production/reliability.ts`.
