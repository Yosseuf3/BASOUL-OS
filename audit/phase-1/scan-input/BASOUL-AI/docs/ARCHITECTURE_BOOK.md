# YOSSEUF R1 Architecture Book

Version 1.0.0 freezes the approved modular architecture. The web interface composes Conversation, Memory, Personality, Knowledge, Vision, Agency, Companion, Dashboard, and Operations while retaining explicit boundaries between them. Conversation depends on a provider-neutral contract; memory remains user-owned; visual inputs remain temporary untrusted evidence; agency remains approval gated; connectors remain read-only or preview-only.

The production path is UI → validated App Router API → domain engine → neutral provider or bounded connector → safe response. Server-only secrets never cross the client boundary. Failure is explicit: providers fall back, unavailable durable memory degrades without claiming persistence, partial connector results remain attributed, and reversible operations retain execute, verify, and undo contracts.

The canonical detailed architecture remains `ARCHITECTURE.md`, with decisions in `ADR.md`, APIs in `API.md`, modules in `MODULES.md`, and production controls in `PRODUCTION_CERTIFICATION.md`. No v1.0.0 change expands the frozen feature, API, architecture, privacy, or permission boundary.
