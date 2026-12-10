# ADR-0002: Offline, Mock-First Execution

**Status:** Accepted · **Date:** 2026-08-01

All experiments default to deterministic mocks, synthetic fixtures, zero cost, and network disabled. Live execution is absent from the v0.1.0 runner. This makes CI credential-free and prevents accidental spend or disclosure.
