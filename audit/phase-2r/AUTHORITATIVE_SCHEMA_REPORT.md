# Authoritative schema report

STATUS: PARTIAL. Current authoritative accounting schema is BLOCKED. All database execution in this phase used a fresh network-isolated historical fixture with synthetic data. No current production schema clone was obtained; no financial SQL correction, new migration or production database request was made.

| Access/evidence path | Observed result | Decision |
| --- | --- | --- |
| Repository source default | lib/supabase/config.ts names qwvipqxjrfgdpaoumkns; public URL environment override exists | Candidate project identity, not proof of current deployed override; no key/environment values exported |
| Supabase connector list_projects | Three platform projects; Accounting absent | Use direct management lookup only |
| Connector get_project id=qwvipqxjrfgdpaoumkns | MCP error -32600: You do not have permission to perform this action | No database metadata call through this context |
| Existing CLI projects list | Accounting software qwvipqxjrfgdpaoumkns is INACTIVE; validation drzsfeqtftvjbaruikcm also INACTIVE | No database-backed request; do not activate |
| Canonical backend okghyypmkymxvtsuvdvb | Management ACTIVE_HEALTHY; prior explicit wake-on-supported-request hibernation signal unresolved | Separate project; not a substitute for Accounting definitions or authorization |
| Local Git refs | 64 SQL blobs scanned; no CREATE FUNCTION save_purchase_invoice_draft | Historical/source evidence only; inaccessible refs/effective DB state not inferred |

The initial abbreviated CLI output did not include its final project entries; the complete list corrected that preliminary interpretation. Authoritative blocker is not a universal lack of CLI access: Accounting is visible to existing CLI credentials but INACTIVE. Connector permission denial remains a separate exact observation. No role/profile/permission settings changed.

Fresh current collection coverage: migration ledger versions/checksums, table/column definitions, routine definitions/signatures, triggers, policies, routine/table ACLs, constraints and indexes: all BLOCKED / not fetched. Management engine version metadata is not a schema capture. Current deployed environment binding was not retrieved.

| Routine | Current authority | Historical candidate/model availability |
| --- | --- | --- |
| public.has_org_role | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.can_admin_org | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.assert_same_organization_account | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.assert_open_period | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.next_journal_number | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.post_credit_note_core | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.post_sales_invoice | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.ensure_default_inventory_location | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.post_purchase_invoice | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.post_payment | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.create_organization_with_owner | BLOCKED; 0 current definitions collected | Historical model contains candidate |
| public.save_purchase_invoice_draft | BLOCKED; 0 current definitions collected | Missing even in available historical candidates |

Metadata-only capture recipe: authoritative-metadata-query.sql. It is NOT EXECUTED remotely. It opens READ ONLY, queries only pg_catalog/information_schema, avoids business views/routine execution and customer/financial/Auth rows, and discovers migration-ledger column names before any later reviewed ledger version/checksum query. Stored migration statement payloads are not selected. Any future naturally-active authorized capture must check definitions for embedded credentials before exporting them; secrets must be withheld/redacted with evidence hashes. No credential retrieval/export or activation is authorized by this recipe.
