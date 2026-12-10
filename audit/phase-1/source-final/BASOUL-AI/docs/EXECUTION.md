# Execution, Verification, and Undo

`DagScheduler` computes dependency waves: independent steps run in parallel, while dependencies remain sequential. Steps may have result conditions, bounded retries, and declared failure branches. The orchestrator stops subsequent waves on failed or blocked results.

Every reversible action implements `execute`, `undo`, and `verify`. Success is reported only after verification. Rollback creates its own record and is not considered successful until rollback verification passes. Missing plugins and missing permissions fail closed.
