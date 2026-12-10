# Durable memory rollback

Export affected user records before rollback. Disable application writes, then drop `r1_consolidate_memories`, `r1_expire_memories`, the update trigger and function, and finally `public.r1_memories`. Dropping the table permanently removes memory data and therefore requires a separately confirmed destructive operation. Never automate this rollback in Alpha.
# v0.4 rollback

The v0.4 migration adds columns and user-owned preference, personality, and audit tables. Roll back application code first; the v0.3 provider continues to ignore the added columns. Do not automatically drop memory data. After an approved export and retention review, operators may drop the v0.4 functions, indexes, and auxiliary tables. Renaming `domain` back to `kind` and `soft_deleted_at` back to `deleted_at` is required only when returning to the v0.3 schema contract.
