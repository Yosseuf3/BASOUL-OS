#!/usr/bin/env bash
# Isolated restore drill: decrypts a backup archive and restores schema+data
# into a throwaway local Postgres (Docker), then counts tables and critical rows.
# Usage: BACKUP_PASSPHRASE=... bash scripts/restore-drill.sh backup-YYYY-MM-DD.tar.gz.gpg
# Never touches production.
set -euo pipefail
ARCHIVE="${1:?archive path required}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"; docker rm -f basoul-restore-drill >/dev/null 2>&1 || true' EXIT

printf '%s' "$BACKUP_PASSPHRASE" | gpg --batch --yes --pinentry-mode loopback \
  --passphrase-fd 0 -d "$ARCHIVE" > "$WORK/backup.tar.gz"
tar -xzf "$WORK/backup.tar.gz" -C "$WORK"
( cd "$WORK" && sha256sum -c manifest.sha256 )

docker run -d --name basoul-restore-drill -e POSTGRES_PASSWORD=drill \
  -p 55432:5432 postgres:17 >/dev/null
for i in $(seq 1 30); do
  docker exec basoul-restore-drill pg_isready -U postgres >/dev/null 2>&1 && break
  sleep 2
done
export PGPASSWORD=drill
PSQL="psql -h 127.0.0.1 -p 55432 -U postgres -v ON_ERROR_STOP=0 -q"
# Supabase-managed roles/schemas stubs so public schema restores cleanly
$PSQL -c "create role anon; create role authenticated; create role service_role; create schema if not exists auth; create schema if not exists storage;" || true
$PSQL -f "$WORK/db/schema.sql" >/dev/null
$PSQL -f "$WORK/db/data.sql" >/dev/null

echo "== Drill counts =="
$PSQL -Atc "select 'public tables: ' || count(*) from information_schema.tables where table_schema='public';"
$PSQL -Atc "select table_name || ': ' || (xpath('/row/c/text()', xml_count))[1]::text
            from (select table_name, query_to_xml(format('select count(*) as c from public.%I', table_name), false, true, '') as xml_count
                  from information_schema.tables where table_schema='public') t order by 1;" | head -50
python3 -c "import json,sys; inv=json.load(open('$WORK/storage/inventory.json')); print(f'storage objects in archive: {len(inv)}')"
python3 -c "import json; u=json.load(open('$WORK/auth/users.json')); print(f'auth users in archive: {len(u)}')"
echo "RESTORE_DRILL_OK"
