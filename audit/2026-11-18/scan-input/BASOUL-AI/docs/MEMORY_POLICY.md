# Memory Policy

Every candidate is classified before persistence:

- `never-store`: passwords, API keys, payment details, diagnoses, government identifiers, private authentication codes, and highly sensitive personal data.
- `ask-before-storing`: contextual information that may be useful but lacks an explicit durable preference.
- `store-transparently`: an explicit, non-sensitive preference whose proposal remains visible and reversible.
- `temporary-only`: context explicitly limited to the current session.

The proposal interface supports accept, edit, reject, remember once, always remember this category, and never remember this category. Category rules never override `never-store`. Memory-disabled and private temporary sessions skip retrieval and proposals.

R1 must never claim to remember something when retrieval returns no record. “Why did you remember this?” is answered from source and audit metadata. “Forget this” soft-deletes the selected record. “Don’t use this memory” excludes it without destroying it.
