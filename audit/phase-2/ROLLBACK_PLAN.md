# Rollback plan

No production change occurred; no production rollback is authorized. The isolated branch is codex/basoul-remediation-p2 and its parent is a5cb200be93d791cbd3414802ede5f77d7998745. Five coherent local commits are recorded in SOURCE_CHANGE_MANIFEST.json, together with hashes of all changed files. patches/BASOUL-Accounting.patch and .mbox preserve the full source delta; a reverse apply --check passed. rollback-snapshots/BASOUL-Accounting-parent.tar preserves the P1 parent.

For approved source rollback, create another separate worktree and revert the recorded commits in reverse order, or create a new worktree directly at the parent. Preserve user branches and uncommitted work; do not reset existing worktrees or force-push. Reverting authorization guards reintroduces documented risks and requires engineering risk review. No database down migration or production inverse is proposed. Both new migration preconditions must be checked against reviewed authoritative current metadata before any later rollout.

Local synthetic test containers are stopped and retained for review; no database volume/resource deletion is performed. The diagnostic replay is explicit --historical and never accepts a hosted URL. One-time audit setup/commit/apply scripts intentionally refuse unexpected state and should not be blindly rerun.
