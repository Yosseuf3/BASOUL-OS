# Architecture

Architecture is documented at two levels: the ecosystem map in this directory and durable decisions in `decisions/`.

## System boundaries

- Product repositories own user-facing capabilities and their runtime operations.
- Platform repositories own shared identity, data, automation, and observability primitives.
- HQ owns ecosystem metadata, standards, decision history, roadmap, and operating policy.

Avoid hidden coupling. A cross-repository dependency must appear in the registry and expose a versioned contract with a named owner.
