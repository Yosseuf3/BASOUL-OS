# Accounting Production authorization baseline

Captured read-only on 2026-08-24 from the BASOUL Accounting Production schema.
No table row data, secrets, Auth records, or customer data are included.

## Inventory

| Object | Count |
| --- | ---: |
| Public tables | 45 |
| Public columns | 481 |
| Constraints | 306 |
| Indexes | 199 |
| Functions | 57 |
| Views | 12 |
| Triggers | 20 |
| RLS policies | 135 |
| Table grants | 1,582 |
| Routine grants | 219 |
| Migration metadata entries | 52 |
| Types | 9 |
| Sequences | 1 |
| Extensions | 5 |

## Files

- `accounting-production-schema-2026-08-24.json`: machine-readable schema and
  authorization metadata.
- `accounting-production-policies-2026-08-24.json`: exact policy inventory.
- `accounting-production-schema-2026-08-24.sql`: local-only replay script. Views
  are dependency-ordered; it is not an authorized Production migration.
- `accounting-production-authorization-2026-08-24.sql`: authorization-focused
  schema excerpt for review.

The baseline confirms a known defect in the three `organization_invitations`
team-admin policies: `user_roles.user_id` (an `app_users.id`) is compared directly
with `auth.uid()`. Those UUID domains are distinct. The staging migration must
replace this condition; Production remains unchanged.
