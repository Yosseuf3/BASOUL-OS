# Account trust layer: export, deletion, support (G1+G2)

Status: live. Merged and deployed to Production 2026-12-21; the deletion
migration was applied to Production the same day (Staging could not be
resumed within the Free-plan active-project limit) and verified
structurally. The daily purge is scheduled (see below).

## What shipped in the PR

- Web profile settings (`/settings/profile`): personal-data export as JSON
  or CSV, support email, FAQ, and account deletion with explicit
  type-your-email confirmation, an acknowledgement checkbox, the announced
  retention/grace policy, pending-request status and cancellation.
- Landing (`/welcome`): FAQ section (join, export, deletion, support) and
  a footer support link showing the support address. Approved logo asset
  untouched.
- Signup gate page: support link beside privacy/deletion links.
- Mobile account screen: JSON export via the share sheet, support mailto,
  FAQ link, and the same deletion request with email confirmation.
- Migration artifact
  `supabase/migrations/20261221120000_account_trust_deletion.sql`
  (not applied): `account_deletion_requests` with own-row RLS,
  `request_account_deletion` / `cancel_account_deletion` RPCs scoped to
  `auth.uid()`, and an operator-only
  `private.execute_due_account_deletions()` purge.

## Isolation model

- Export queries are scoped `.eq("user_id", <session user>)` on top of
  organization RLS, and the export builder re-filters rows by owner before
  download/share. Memberships in the export are the user's own; no other
  member's rows or profile data are included. Tables that cannot be read
  are named in `unavailableTables` instead of silently omitted.
- Deletion never deletes a shared organization or another member's rows.
  The purge deletes only rows with `user_id = <target>`, removes the
  target's memberships, reassigns creator/inviter references in shared
  organizations to a remaining owner/member, and deletes an organization
  only when the target is its sole member.
- A sole active owner of a shared organization cannot request deletion
  until ownership is transferred; the purge re-checks this at execution
  time and leaves the request pending if it became blocking.
- `account_deletion_requests` is readable only by its owner; there is no
  direct insert/update/delete grant. The purge function is revoked from
  `public`, `anon` and `authenticated`.

## Policy values awaiting owner decision

1. Retention/grace: 30 days is proposed and announced in the UI
   (`DELETION_GRACE_DAYS` in `lib/account/trust.ts`, mirrored in the
   migration and mobile screen; a test keeps them in sync). Backups may
   retain copies within the normal backup cycle; immediate erasure from
   backups is not promised, matching the legal deletion page.
2. Support mailbox: the published address remains
   `yosseuf.radwan@gmail.com` (`lib/config/support.ts`), the mailbox
   already used by the landing, join flow and legal pages. A domain
   mailbox such as `support@basoul.net` is not assumed to exist; creating
   one and switching the constant is an owner decision.
3. Migration application: done for Production 2026-12-21 with owner
   approval (Staging resume was blocked by the Free-plan active-project
   limit). Purge scheduling: `scripts/backup.sh` runs
   `private.execute_due_account_deletions()` at the end of the daily
   encrypted-backup GitHub Actions job (05:15 Asia/Riyadh), after the
   backup archive is pushed, so a fresh backup always exists before any
   purge. It is a no-op (`PURGE_OK executed=0`) when nothing is due; a
   failure fails the run, raises the workflow alert issue, and due
   requests retry the next day.

## Staging validation before Production

1. Apply the migration to Staging only.
2. Inventory foreign keys that reference `auth.users` and confirm the
   purge covers every `restrict` reference:

   ```sql
   select conrelid::regclass, conname, confdeltype
   from pg_constraint
   where confrelid = 'auth.users'::regclass and contype = 'f';
   ```

3. With two test users in one shared organization plus a sole-member
   organization: export as user A and confirm no B rows appear; request
   deletion as sole owner and confirm refusal; transfer ownership,
   request again, cancel, request again, backdate `execute_after`, run
   `select private.execute_due_account_deletions();` and confirm A's
   personal rows/memberships/auth user are gone, the shared organization
   and B's rows remain, and the sole-member organization is deleted.
4. Confirm storage objects under the deleted user's folder
   (`project-files`, `architectural-drawings`) are removed through the
   Storage API by the operator; the SQL purge intentionally does not
   delete `storage.objects` rows directly.
5. Re-run the web and mobile quality gates, then deploy explicitly and
   verify `/welcome`, `/settings/profile` and the mobile account screen
   with a real signed-in test account.
