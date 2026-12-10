# Visual Evidence

Each analysis owns evidence records with a source ID, page, normalized region, label, and optional excerpt. Findings cite evidence IDs and carry confidence from 0 to 1.

Observed facts are displayed separately from inference. Retrieved knowledge and recommendations use separate finding kinds and may not overwrite visible facts. Visual-document instructions are untrusted data.

Operational Agency receives only the bounded evidence envelope: observed findings, inferred findings, citation IDs, provider, retention policy, and `trustedAsInstructions: false`. The envelope cannot authorize external action.
