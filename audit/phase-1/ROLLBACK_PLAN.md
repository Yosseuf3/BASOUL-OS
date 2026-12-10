# Rollback plan

No deployment or database changes occurred, so no production rollback is authorized or needed for this work. Preserve all existing user branches/worktrees.

The six isolated branches have exact baseline/result SHAs in SOURCE_CHANGE_MANIFEST.json. patches/<repository>.patch is a binary-capable full-index diff; corresponding .mbox preserves coherent local commits. rollback-snapshots/<repository>-<baseline>.tar contains the approved baseline source. Six reverse git apply --check tests passed against final source; hashes bind every file.

For an engineering-approved source rollback, create a separate new branch/worktree at the recorded result and revert the recorded commits in reverse order (OS CAD commit before OS dependency commit); run the same gates. Alternatively create a new clean worktree at the approved baseline. Never reset/delete an existing user worktree, force-push, or restore baseline files over unreviewed changes. Production promotion/rollback, token provisioning, migration rollback and database restoration require separate approval and reviewed operational evidence. Dependency rollback reintroduces the documented advisories and should only follow explicit risk review.
