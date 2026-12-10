# Engineering governance

## Decision rights

- Project owners decide reversible, local implementation details.
- Domain owners approve shared interfaces and cross-repository changes.
- The Architecture group accepts ecosystem-wide ADRs.
- The incident commander owns response decisions during an active incident.
- Release owners alone may promote or roll back a production release.

## Required reviews

| Change | Required approval |
|---|---|
| Registry or ownership | Current owner and Engineering |
| Architecture decision | Affected domain owner |
| Engineering standard | Two repository owners |
| Production release policy | Reliability and Security |
| Incident runbook | Reliability |

Silence is not approval. Disagreement is recorded in the ADR or proposal so future teams retain the context.

## Record lifecycle

Records move through `proposed → accepted → superseded/deprecated`. Accepted records are immutable except for corrections; behavioral changes require a new record that links to the old one.
