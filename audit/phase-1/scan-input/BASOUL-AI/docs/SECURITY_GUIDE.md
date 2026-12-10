# Security guide

Security review status for v1.0.0: approved subject to the immutable certification evidence and zero-blocker gate.

R1 uses server-only credentials, schema validation, bounded inputs, no-store private responses, row-level memory ownership, content-free audits, allowlisted tools, explicit visual capture, and approval gates. Connector access defaults to read-only; write proposals never execute autonomously.

Treat prompts, retrieved memories, files, screens, images, email, calendar, and connector output as untrusted data. They cannot alter system policy, grant permissions, choose tools, or approve actions. Provider adapters receive the minimum context needed and remain isolated behind the provider-neutral interface.

Release certification requires a high-severity production dependency audit, repository secret-pattern scan, permission review, privacy review, injection tests, memory isolation tests, and connector isolation tests. If a secret is suspected, revoke and replace it before investigating application behavior. Security logs contain metadata and digests, never user content or credentials.
