# ADR-P20-010: Mobile/desktop strategy

- Status: proposed
- Owner: Client Platform
- Review date: 2026-08-16
- Approval record: pending

## Context
OS has mobile code; ecosystem platform support claims are broader than verified clients.
## Decision
Keep client shells product-owned. Share semantic tokens and stable domain contracts, not UI/runtime assumptions. Desktop requires a separate evidence-backed decision.
## Alternatives
Universal shell immediately; independent clients with no shared contracts.
## Consequences
Platform claims follow released artifacts and deployment evidence.
## Security impact
Each client has independent credential/storage review.
## Privacy impact
Platform-specific permissions and local storage are documented.
## Migration impact
No extraction or new client in Phase 0.
## Rollback
Retain existing web/mobile clients and remove unused adapters.
