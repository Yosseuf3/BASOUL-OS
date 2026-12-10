# Official documentation metadata standard

Status: active adoption baseline

Owner: Documentation Guild
Schema: `schemas/document-metadata.schema.json`

Every newly created or materially revised official document should carry all schema fields in front matter or an adjacent `.metadata.json` file. `unknown` is permitted when evidence is missing. Existing documents are not rewritten during Phase 0.

Adoption order: security and operations documents, ADRs, release notes, architecture, product guides, then research. Validation becomes required per repository only after that repository declares an adoption date and exception owner.

Examples are stored in `governance/examples/document-metadata/` for architecture, ADR, release notes, security guide, research, and product guide. Security classifications and privacy handling must be meaningful, not decorative. `source` and `repository` identify provenance; `authority` identifies conflict resolution.
