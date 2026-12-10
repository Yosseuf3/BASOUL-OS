# Schema drift report

Status: PARTIAL. Isolated local source execution only. The PostgreSQL financial model uses the exact historical 2026-08-24 metadata capture, its captured routine ACLs, 12 subsequent canonical migrations and two P2 authorization guards. It is not an attestation of current production definitions, data or permissions.

Canonical-only empty PostgreSQL replay fails at the first migration: relation public.organizations does not exist. Original SQL is preserved; no base tables or core functions were fabricated to bypass the failure. The historical prelude/schema plus 12 later canonical migrations replay successfully; P2 authorization guards then apply in the disposable model.

The historical renderer has a confirmed authorization fidelity defect: routine ACL revocations/grants are omitted. For example, captured zatca_next_document_number permits postgres/service_role, but the original replay leaves default PUBLIC EXECUTE. The test-only routine-acls.sql deterministically restores all 219 captured EXECUTE grant records over 57 unique signatures, before later canonical migrations. No overloaded mapping is guessed; the generator refuses ambiguity. Source metadata and derived hashes are retained. Runtime witness confirms anon/authenticated cannot execute that routine while service_role can.

Function-text comparison: {"IDENTICAL_HISTORICAL_BODY":49,"CHANGED_OR_FORMATTED_BY_CANONICAL_REPLAY":8,"ADDED_IN_REHEARSAL":31}. Text differences may include formatting and canonical replacements; they are not all semantic defects. Exact before/after hashes are in schema-drift.json.

44 captured migration versions have no matching canonical filename, and 26 canonical versions have no exact captured ledger version (including two P2 files). Several historical migration names/timestamps differ from checked-in filenames. This establishes inventory mismatch, not proof that a production migration is absent or unapplied. No filenames were renamed and no migration history rewritten.

Current production migration ledger, core definitions, ACLs and drift remain BLOCKED. No hosted query, database wake, dump or migration application was attempted. Engineering needs reviewed current metadata, signatures and grants before approving a current baseline.
