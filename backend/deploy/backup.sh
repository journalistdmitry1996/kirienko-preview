#!/usr/bin/env bash
# Run on approved Russian infrastructure only. Requires age, docker compose.
# Recipient is public encryption key; private recovery key stays offline.
set -euo pipefail
umask 077
: "${AK_BACKUP_DIR:?set local encrypted backup directory}"
: "${AK_BACKUP_RECIPIENT:?set age recipient}"
cd "$(dirname "$0")/.."
mkdir -p "$AK_BACKUP_DIR"
stamp=$(date -u +%Y%m%dT%H%M%SZ)
tmp=$(mktemp "$AK_BACKUP_DIR/.backup.XXXXXX")
trap 'rm -f "$tmp"' EXIT
docker compose exec -T db sh -ec 'PGPASSWORD="$POSTGRES_PASSWORD" pg_dump --format=custom --no-owner --no-acl -U "$POSTGRES_USER" "$POSTGRES_DB"' | age -r "$AK_BACKUP_RECIPIENT" -o "$tmp"
test -s "$tmp"
mv "$tmp" "$AK_BACKUP_DIR/kirienko-$stamp.dump.age"
printf '%s\n' "Encrypted backup created: $stamp"
