# Production candidate security review

Companion inputs are validated and rate limited. Calendar remains read-only by default, file deletion is manual, and automation plans are non-executable previews. Connector credentials remain server-only and no secret or personal content is written to operational logs.

Connected engineering sources are read-only, rate limited, timeout bounded, and audited without content. Recommendations cannot invoke merge, release, deployment, issue, email, calendar, or other external-write capabilities.

Multimodal uploads are bounded, rate limited, and untrusted. Prompt-like evidence is isolated from instruction and tool channels. Evidence cannot bypass approval. Responses are no-store and safe errors omit source content, credentials, and provider details.

Protected assets are provider credentials, user memory, conversation content, ecosystem authority, and external systems. Threats include secret disclosure, cross-user memory access, prompt injection through retrieved documents, tool argument injection, write escalation, denial of service, and misleading tool success.

Controls include server-only secrets, strict input schemas and size limits, timeouts, retry ceilings, rate-limit primitives, RLS ownership checks, sensitive-memory rejection, approved-source ingestion, untrusted-context instructions, allowlisted tools, permission gates, double confirmation for destructive intent, safe errors, and audit records without raw inputs or credentials.

Residual Alpha risks: production Supabase must be provisioned and its migration/advisors verified; application rate limiting is process-local until a shared store is configured; OpenAI project billing and budget alerts are Platform controls. Autonomous writes, voice, and biometric vision remain out of scope.
# Memory threat model (v0.4)

Primary threats are cross-user access, sensitive-data capture, prompt injection through remembered content, stale-memory precedence, export leakage, unauthorized deletion, and privileged database functions. Controls include user-owned RLS on every exposed table, authenticated-role policies with `auth.uid()` predicates, `USING` plus `WITH CHECK` for updates, security-invoker functions, input/output limits, sensitive-pattern rejection, untrusted-memory framing, explicit source disclosure, current-input precedence, confirmed hard deletion, content-free audit metadata, rate-limit boundaries, and deterministic CI tests.
# Visual security in v0.6

Visual inputs use MIME and extension allowlists, a 12 MB limit, bounded request metadata, no-store responses, injection-pattern isolation, and safe errors. Visual content is treated as untrusted data and cannot modify policies, permissions, or Agency approval state. See `THREAT_MODEL.md`.
