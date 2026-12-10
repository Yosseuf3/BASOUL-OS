# Manual encrypted backup operations — November 3, 2026

Owner adopted30 days as a provisional operating target, **not automatic expiry or a public/legal guarantee**. No deletion is authorized. Provider-managed copies and Android signing credentials/releases are separate and must not be swept into this target.

## Known inventory and validation

Inspected scope: E:\Codex\Backups\BASOUL-OS and its known recovery directories, not all machines/cloud storage. Private detailed inventory: `E:\Codex\Backups\BASOUL-OS\play-launch-20261028\MANUAL_BACKUP_INVENTORY_2026-11-03-v2.json`. It records paths, receipt capture date, filesystem timestamps, categories, sizes and current ciphertext SHA256. The initial null inventory after a date-parsing failure is superseded byv2; no backup artifact was altered.

One known recovery set: recovery-20261026, exact OS project okghyypmkymxvtsuvdvb, capture completed2026-10-26T16:59:12.733Z. Fifteen encrypted files comprise8 recovery payloads (database, roles,6 Storage objects),2 metadata artifacts and5 diagnostic/probe artifacts. All8 recovery payload hashes match their existing integrity index; total9 indexed encrypted files match,0 mismatches,6 files not baselined in that older index. Do not call those6 historically verified merely because a new hash exists.

Existing capture receipt RESTORE_VERIFIED; restore receipt PASS completed2026-10-26T22:35:59.116Z, test container stopped. This reuses actual previous restore evidence; no new restore or decrypted-data inspection. Before any future purge proposal recheck receipts/integrity and prove a newer usable restore set, then obtain separate exact-deletion approval. No signing key, APK/AAB or rollback deployment is a database-cleanup candidate.

## Review mechanism

Temporary operator: application owner. Review on each new capture, before any old-copy deletion proposal and before the30-day target. For this set, review by **November18,2026**; target review **November25,2026** (capture-based, Africa/Cairo date). These are review dates, not scheduled erasures. Prepare and restore-test a replacement before proposing removal of an older set. If no usable replacement or legal/operational basis is established, retain the protected copy, record the reason/next review and escalate rather than automatically delete or claim the target met.

The private register stores capture/restore receipt references, integrity results, operator, review-by/target, decision, exception reason and next review. This document and inventory establish the procedure; no background timer/calendar reminder/deletion job was installed and no monitoring history is invented. The owner must perform the dated review; future automation would require a separate non-destructive implementation.

## Provider separation

Supabase organization API currently says Free. Official paid backup periods do not apply to a nonexistent paid managed-backup entitlement. Storage objects are distinct from database backups. Log access periods depend on plan/usage and are not proof all provider copies are erased. Vercel Hobby log visibility and deployment retention are different categories. OpenAI response-state, abuse-monitoring and account controls also differ; do not apply the manual30-day target to any of them.

No provider setting, Production database, backup ciphertext/key file or BASOUL Accounting artifact changed. Public privacy copy must describe recovery copies and review criteria without claiming automatic deletion within30 days.
