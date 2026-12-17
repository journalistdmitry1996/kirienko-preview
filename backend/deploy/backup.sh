#!/usr/bin/env bash
# Approved Russian infrastructure only (or an isolated synthetic CI fixture).
# Public recipient key; private recovery key stays offline.
set -euo pipefail
umask 077
: "${AK_BACKUP_DIR:?set local encrypted backup directory}"
: "${AK_BACKUP_RECIPIENT:?set age recipient}"
[[ "$AK_BACKUP_DIR" = /* ]] || { echo "Use an absolute backup directory" >&2; exit 1; }
cd "$(dirname "$0")/.."
mkdir -p -- "$AK_BACKUP_DIR"
dest="$(realpath "$AK_BACKUP_DIR")"
repo="$(realpath ..)"
case "$dest/" in "$repo/"*) echo "Backup destination must be outside the repository" >&2; exit 1;; esac
stamp=$(date -u +%Y%m%dT%H%M%SZ)
tmp=$(mktemp "$dest/.backup.XXXXXXXX")
trap 'rm -f -- "$tmp"' EXIT
suffix="${tmp##*.backup.}"
docker compose exec -T db sh -ec 'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump --format=custom --no-owner --no-acl -U "$POSTGRES_USER" "$POSTGRES_DB"' | age -r "$AK_BACKUP_RECIPIENT" > "$tmp"
test -s "$tmp"
chmod 600 "$tmp"
mv -- "$tmp" "$dest/kirienko-$stamp-$suffix.dump.age"
printf '%s\n' "Encrypted backup created: $stamp"
