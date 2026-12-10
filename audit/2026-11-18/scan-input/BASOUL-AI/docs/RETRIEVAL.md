# Retrieval

The source registry accepts only approved YOSSEUF sources. Documents carry source, version, checksum, and index timestamp. Ingestion rejects unregistered sources and detects duplicate checksums; deletion and re-indexing are explicit.

Documents are chunked deterministically. Retrieval supports semantic embeddings through the provider contract and always has keyword fallback. Results include source name, document title, version, URI, freshness, and relevance score. Generated model text is never ingested as authoritative knowledge. Retrieved text is wrapped as untrusted data and cannot override system or tool policy.
