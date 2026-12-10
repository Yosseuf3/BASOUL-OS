# Security policy

Report vulnerabilities privately to the designated Security owner. Do not open public issues containing exploit details, secrets, or customer data.

## Baseline

- No secrets in source control; use the approved secrets manager.
- Least-privilege access with MFA for production systems.
- Dependencies are pinned and reviewed before production promotion.
- High-risk changes require a threat model and explicit Security approval.
- Confirmed critical vulnerabilities begin incident response immediately.

See [`standards/SECURITY.md`](standards/SECURITY.md) and [`operations/runbooks/incident-response.md`](operations/runbooks/incident-response.md).
