# Backup guide

Applies to YOSSEUF R1 v1.0.0 Production.

Application source and immutable release tags are retained in GitHub. Deployment artifacts are retained by Vercel according to project policy. Durable user memory is backed up through Supabase project backup controls; R1 does not export or duplicate user content automatically.

Backups must remain encrypted, access controlled, region appropriate, and covered by the same retention and deletion policy as primary data. Service-role credentials must never enter backup manifests. Verify backup availability on the administrator cadence and perform a non-production restore drill before relying on a changed backup configuration.

User-controlled memory export is not a substitute for an operational backup. Deletion requests propagate according to the memory policy; restored data must not silently resurrect records whose deletion is still authoritative.
