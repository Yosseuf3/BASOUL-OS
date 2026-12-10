# Audit and Reports

Every execution records timestamp, goal, plan id, execution id, actions, results, duration, errors, rollback ids, and actor. In-memory records are frozen and exposed as copies. Production persistence can replace the sink without changing orchestration.

Reports contain a human-readable summary, completed and failed actions, warnings, elapsed duration, artifact ids, and rollback ids. Reports never claim an external action occurred unless its adapter result and verification confirm it.
