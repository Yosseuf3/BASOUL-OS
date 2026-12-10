# Accounting schema inventory

Status: PARTIAL. Isolated local source execution only. The PostgreSQL financial model uses the exact historical 2026-08-24 metadata capture, its captured routine ACLs, 12 subsequent canonical migrations and two P2 authorization guards. It is not an attestation of current production definitions, data or permissions.

Source chain: current GitHub main 28820e1703613783f918b64dc4ce9015637ab7e8; retained P1 parent a5cb200be93d791cbd3414802ede5f77d7998745; final local result e88a4e05f3137d6babdc8ea8998a8179b4bd8e48. Canonical baseline has 32 migrations; P2 adds two forward authorization migrations (34 total). The historical capture is commit 99eb34b838649bf136ffe3b90b3d31e7af802e88, original schema blob 98d9057aff602c1a5b0b46c63ee10fd0599d08ea. Its README explicitly describes metadata-only local replay. No customer rows or production Auth records are imported.

| Object | Historical capture | Final local model |
| --- | --- | --- |
| Tables | 45 | 47 |
| Functions | 57 | 88 |
| Views | 12 | 12 |
| Triggers | 20 | 22 |
| Policies | 135 | 146 |
| Constraints | 306 | 325 |
| Public/private columns | 481 | 627 including information_schema view columns |
| Table privilege rows | 1582 | 1598 |
| Captured routine grant rows | 219 | projected before later canonical grants |

All object names, definitions, signatures, owners, grants, RLS flags, triggers, constraints, columns and view options are in evidence/local-catalog.json. Every migration path, hash, line count and detected CREATE object is in evidence/schema-inventory.json. Static SQL indexing is not a full dynamic SQL parser; runtime catalog is authoritative for this local model only. 32 SECURITY DEFINER routines are inventoried separately.

Missing production-migration definitions and available provenance:

| Routine | Authority | Available in historical+canonical model | Historical sources |
| --- | --- | --- | --- |
| public.has_org_role | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:601; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:2095; d639c09922a964bd2e3f58907aa3102efbe35f0a supabase/rehearsal/003_forward.sql:9 |
| public.can_admin_org | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:386; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:1880; d19ace00a6de7edd52de0d6a533223ce45c1bc4e supabase/rehearsal/001_baseline.sql:40; d639c09922a964bd2e3f58907aa3102efbe35f0a supabase/rehearsal/003_forward.sql:12; 2c57cca446d742c25911879de24de31061c9c624 supabase/rehearsal/004_rollback.sql:17 |
| public.assert_same_organization_account | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:373; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:1867 |
| public.assert_open_period | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:305; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:1799 |
| public.next_journal_number | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:615; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:2109 |
| public.post_credit_note_core | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:627; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:2121 |
| public.post_sales_invoice | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:725; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:2219 |
| public.ensure_default_inventory_location | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:582; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:2076 |
| public.post_purchase_invoice | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:676; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:2170 |
| public.post_payment | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:1680; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:3174 |
| public.create_organization_with_owner | HISTORICAL_CANDIDATE_ONLY | Yes | 4dc4310730560fd55855c3b85d6583e0f519a2b2 docs/baselines/production/accounting-production-authorization-2026-08-24.sql:537; 98d9057aff602c1a5b0b46c63ee10fd0599d08ea docs/baselines/production/accounting-production-schema-2026-08-24.sql:2031 |
| public.save_purchase_invoice_draft | MISSING_AUTHORITATIVE_DEFINITION | No |  |

No available authoritative current definition was found for public.save_purchase_invoice_draft. The other eleven entries have historical source candidates, not effective production attestations. Test fixture copies do not promote these definitions into the production migration tree. The original static inventory also lists 33 referenced relations without canonical CREATE TABLE definitions (including view names); see tablesReferencedWithoutCanonicalCreate.
