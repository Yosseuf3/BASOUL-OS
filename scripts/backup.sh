#!/usr/bin/env bash
# BASOUL OS daily encrypted backup: DB (roles+schema+data) + auth export + Storage sync
# -> private GitHub repo (encrypted archives only, no plaintext ever pushed)
# Required env (GitHub Actions secrets, never printed):
#   SUPABASE_DB_URL            session-pooler connection string incl. DB password
#   SUPABASE_URL               https://okghyypmkymxvtsuvdvb.supabase.co
#   SUPABASE_SERVICE_ROLE_KEY  for Storage list/download only
#   BACKUP_PASSPHRASE          symmetric encryption passphrase
#   BACKUP_REPO_TOKEN          fine-grained PAT, Contents read/write on backup repo ONLY
#   BACKUP_REPO                Yosseuf3/basoul-os-backups (private)
set -euo pipefail
umask 077

DATE="$(date -u +%F)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/db" "$WORK/auth" "$WORK/storage"

echo "== DB dump (roles, schema, data) =="
# Official Supabase CLI dump path for restore into a fresh project.
supabase db dump --db-url "$SUPABASE_DB_URL" -f "$WORK/db/roles.sql" --role-only
supabase db dump --db-url "$SUPABASE_DB_URL" -f "$WORK/db/schema.sql"
supabase db dump --db-url "$SUPABASE_DB_URL" -f "$WORK/db/data.sql" --data-only --use-copy

echo "== Auth export (hashes stay inside the encrypted archive only) =="
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -Atc \
  "select coalesce(json_agg(row_to_json(u)),'[]'::json) from auth.users u" \
  > "$WORK/auth/users.json"
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -Atc \
  "select coalesce(json_agg(row_to_json(i)),'[]'::json) from auth.identities i" \
  > "$WORK/auth/identities.json"

echo "== Storage sync + inventory =="
python3 - "$WORK" <<'PY'
import hashlib, json, os, sys, urllib.request

work = sys.argv[1]
base = os.environ["SUPABASE_URL"].rstrip("/")
key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
headers = {"apikey": key, "Authorization": f"Bearer {key}", "Content-Type": "application/json"}

def call(method, path, body=None):
    req = urllib.request.Request(base + path, method=method, headers=headers,
                                 data=json.dumps(body).encode() if body is not None else None)
    with urllib.request.urlopen(req) as r:
        return r.read()

buckets = json.loads(call("GET", "/storage/v1/bucket"))
inventory = []
for b in buckets:
    name = b["name"]
    # recursive list via prefix walk
    stack = [""]
    while stack:
        prefix = stack.pop()
        items = json.loads(call("POST", f"/storage/v1/object/list/{name}",
                                {"prefix": prefix, "limit": 1000, "offset": 0}))
        for it in items:
            path = f"{prefix}{it['name']}" if not prefix else f"{prefix}/{it['name']}"
            if it.get("id") is None:  # folder
                stack.append(path)
                continue
            data = call("GET", f"/storage/v1/object/{name}/{path}")
            dest = os.path.join(work, "storage", name, path)
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with open(dest, "wb") as f:
                f.write(data)
            inventory.append({"bucket": name, "path": path, "bytes": len(data),
                              "sha256": hashlib.sha256(data).hexdigest()})
with open(os.path.join(work, "storage", "inventory.json"), "w") as f:
    json.dump(inventory, f, indent=2)
print(f"storage objects: {len(inventory)}")
PY

echo "== Manifest + encrypt =="
( cd "$WORK" && find . -type f  ! -name manifest.sha256 -exec sha256sum {} + > manifest.sha256 )
tar -czf "$WORK/backup-$DATE.tar.gz" -C "$WORK" db auth storage manifest.sha256
printf '%s' "$BACKUP_PASSPHRASE" | gpg --batch --yes --pinentry-mode loopback \
  --passphrase-fd 0 --symmetric --cipher-algo AES256 \
  -o "$WORK/backup-$DATE.tar.gz.gpg" "$WORK/backup-$DATE.tar.gz"
sha256sum "$WORK/backup-$DATE.tar.gz.gpg" | awk '{print $1}' > "$WORK/backup-$DATE.sha256"
ls -l "$WORK/backup-$DATE.tar.gz.gpg"

echo "== Push encrypted archive to private backup repo =="
# GitHub rejects files >100MB: split the encrypted archive into 90MB parts when needed.
# Reassemble on restore: cat backup-YYYY-MM-DD.tar.gz.gpg.part-* > backup-YYYY-MM-DD.tar.gz.gpg
DEST="$WORK/repo"
AUTH_HEADER="AUTHORIZATION: basic $(printf 'x-access-token:%s' "$BACKUP_REPO_TOKEN" | base64 -w0)"
export GIT_TERMINAL_PROMPT=0
git -c "http.https://github.com/.extraheader=$AUTH_HEADER" clone --quiet --depth 1 \
  "https://github.com/$BACKUP_REPO.git" "$DEST"
git -C "$DEST" config user.name "basoul-os-backup"
git -C "$DEST" config user.email "backup@basoul.net"

place_archive() {  # $1 = target dir inside repo
  mkdir -p "$DEST/$1"
  rm -f "$DEST/$1"/backup-"$DATE".tar.gz.gpg "$DEST/$1"/backup-"$DATE".tar.gz.gpg.part-*
  size=$(stat -c%s "$WORK/backup-$DATE.tar.gz.gpg")
  if [ "$size" -gt 94371840 ]; then  # >90MiB -> split under GitHub 100MB file limit
    split -b 90m -d -a 3 "$WORK/backup-$DATE.tar.gz.gpg" "$DEST/$1/backup-$DATE.tar.gz.gpg.part-"
    echo "archive split into <=90MB parts"
  else
    cp "$WORK/backup-$DATE.tar.gz.gpg" "$DEST/$1/"
  fi
  cp "$WORK/backup-$DATE.sha256" "$DEST/$1/"
}
place_archive "daily/$DATE"
# Weekly copy on Sundays (UTC), kept 8 weeks
if [ "$(date -u +%u)" = "7" ]; then
  place_archive "weekly/$DATE"
fi

echo "== Retention: daily 14d, weekly 56d (prune dirs) =="
python3 - "$DEST" <<'PYEOF'
import datetime, pathlib, shutil, sys
root = pathlib.Path(sys.argv[1]); today = datetime.date.today()
for prefix, keep in (("daily", 14), ("weekly", 56)):
    base = root / prefix
    if not base.is_dir():
        continue
    for d in sorted(base.iterdir()):
        try:
            day = datetime.date.fromisoformat(d.name)
        except ValueError:
            continue
        if (today - day).days > keep:
            shutil.rmtree(d)
            print(f"pruned {prefix}/{d.name}")
PYEOF
# History growth: pruned archives remain in git history until rewritten. On the 1st
# of each month squash to a single orphan commit holding only the retained tree.
cd "$DEST"
git add -A
if [ "$(date -u +%d)" = "01" ]; then
  git checkout --quiet --orphan squash-tmp
  git add -A
  git commit --quiet -m "backup $DATE (monthly history squash, retention daily14/weekly8)"
  git branch -M main
  git -c "http.https://github.com/.extraheader=$AUTH_HEADER" push --quiet --force origin main
  echo "history squashed (monthly)"
elif git diff --cached --quiet; then
  echo "no changes to push (same-day rerun)"
else
  git commit --quiet -m "backup $DATE"
  git -c "http.https://github.com/.extraheader=$AUTH_HEADER" push --quiet origin main
fi
echo "== Account deletion purge (due requests only) =="
# Runs after the encrypted backup is pushed, so a fresh backup always
# exists before any account is purged. Executes only requests whose
# 30-day grace has elapsed via the operator-only
# private.execute_due_account_deletions(); a safe no-op (executed=0)
# when nothing is due. A failure here fails the run and raises the
# workflow alert issue; due requests simply retry tomorrow.
count=$(psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -Atc \
  "select private.execute_due_account_deletions();")
echo "PURGE_OK executed=$count"
echo "BACKUP_OK $DATE"
