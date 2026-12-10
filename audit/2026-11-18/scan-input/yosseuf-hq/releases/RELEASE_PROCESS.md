# Release process

1. Prepare: freeze scope, assign release owner, classify compatibility, and write notes.
2. Prove: pass tests, security checks, migration rehearsal, and acceptance criteria.
3. Promote: tag the exact commit and deploy through the approved pipeline.
4. Verify: check critical journeys, telemetry, and error budget for at least one observation window.
5. Record: update the release ledger and project registry.
6. Recover: if a stop condition occurs, halt promotion and execute rollback.

Stop conditions include unexplained error-rate growth, failed critical journeys, data integrity risk, security regression, or unavailable rollback.
