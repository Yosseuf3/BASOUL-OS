# Approval and Permission Model

Every action is classified as SAFE, REQUIRES_APPROVAL, or BLOCKED. SAFE means read-only or deterministic local work. REQUIRES_APPROVAL covers external state changes and destructive operations. BLOCKED covers prohibited Alpha actions such as deleting repositories, projects, or databases; disabling security or audit controls; and credential exfiltration.

Approval decisions are approve, reject, modify, or timeout. The immutable history includes actor, time, reason, previous-plan fingerprint, and expiry. Grants are specific to plan, resource, operation, and scope; they expire and can be revoked. Approval never overrides BLOCKED classification.
