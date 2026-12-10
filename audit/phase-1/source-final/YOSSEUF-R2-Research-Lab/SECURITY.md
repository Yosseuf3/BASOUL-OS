# Security

No production credentials, unrestricted shell control, autonomous external writes, or uncontrolled downloads are allowed. Secrets stay in environment storage and are never committed or placed in outputs. CI scans the repository for common credential patterns.

The dashboard is read-only and build-time. Runner v0.1.0 refuses non-dry execution. A future network adapter requires allowlisted destinations, bounded timeouts, redacted logs, cancellation, and security review.

Known dependency findings are tracked in `docs/verification/DEPENDENCY_AUDIT.md`; hosting is blocked while applicable high-severity advisories remain.
