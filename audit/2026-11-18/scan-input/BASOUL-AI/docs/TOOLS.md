# Tools

Permissions are `read`, `propose-write`, `confirmed-write`, and `destructive`. Read-only adapters cover GitHub releases, Vercel diagnostic availability, HQ registry, OS release information, and AI Core status. Repository names and arguments are allowlisted and validated.

Every call emits an audit record. Tool errors return explicit failures and never mutate conversation state. Proposed writes return previews only. Confirmed writes require explicit user confirmation, destructive actions require a second confirmation, and all external write execution remains disabled in v0.2.0 Alpha.
