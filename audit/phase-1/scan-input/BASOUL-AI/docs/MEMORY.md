# Durable Memory

R1 v0.4 supports conversations, projects, decisions, preferences, people, ecosystem events, goals, and routines. Each record carries ownership, full content, a bounded summary, source and source reference, confidence, importance, tags, creation/update/access timestamps, expiry, retention state, and soft deletion time.

`MemoryProvider` defines remember, retrieve, hybrid search, update, forget, summarize, consolidate, expire, export, category deletion, and confirmed hard deletion. `SupabaseMemoryProvider` is the production implementation; deterministic `MockMemoryProvider` keeps CI and credential-free development stable.

Retrieval is user-scoped. PostgreSQL full-text and keyword matching provide the fallback. pgvector cosine search is available when a consistent 1536-dimension embedding provider is configured. Current input always outranks stale memory, and every used memory is disclosed with its source.

Soft deletion is the default. Hard deletion requires the exact confirmation phrase `DELETE ALL MY MEMORIES`. Rollback never silently drops user data.
