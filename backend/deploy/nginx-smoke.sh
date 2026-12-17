#!/usr/bin/env bash
# Synthetic local-only test of the actual public nginx snippets.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp="$(mktemp -d)"
name="ak-nginx-smoke-$$"
cleanup() { docker rm -f "$name" >/dev/null 2>&1 || true; rm -rf "$tmp"; }
trap cleanup EXIT
mkdir "$tmp/public"
chmod 755 "$tmp" "$tmp/public"
printf '<!doctype html><title>Synthetic</title>' > "$tmp/public/index.html"
printf 'synthetic-only' > "$tmp/public/.env"
printf 'synthetic-only' > "$tmp/public/config.yaml"
mkdir "$tmp/public/admin"
printf 'synthetic-only' > "$tmp/public/admin/index.html"
chmod -R a+rX "$tmp/public"
docker run --rm -v "$PWD/deploy:/etc/nginx/kirienko:ro" -v "$tmp/public:/srv/kirienko/public:ro" nginx:stable-alpine nginx -t -c /etc/nginx/kirienko/nginx-ci.conf
docker run -d --name "$name" -p 127.0.0.1::8080 -v "$PWD/deploy:/etc/nginx/kirienko:ro" -v "$tmp/public:/srv/kirienko/public:ro" nginx:stable-alpine nginx -g 'daemon off;' -c /etc/nginx/kirienko/nginx-ci.conf >/dev/null
port="$(docker port "$name" 8080/tcp | sed 's/.*://')"
base="http://127.0.0.1:$port"
for i in $(seq 1 30); do
    if curl -fsS --max-time 2 -D "$tmp/headers" "$base/" -o "$tmp/body"; then break; fi
    sleep 1
done
grep -q Synthetic "$tmp/body"
for header in 'Strict-Transport-Security: max-age=31536000' 'X-Content-Type-Options: nosniff' 'X-Frame-Options: DENY' 'Referrer-Policy: no-referrer' 'Permissions-Policy:'; do
    grep -qi "^$header" "$tmp/headers"
done
grep -i '^Content-Security-Policy:' "$tmp/headers" | grep -q "frame-ancestors 'none'"
for path in /.env /config.yaml /admin/ /admin-static/ /api/unknown /missing; do
    status="$(curl -sS --max-time 5 -D "$tmp/blocked" -o /dev/null -w '%{http_code}' "$base$path")"
    test "$status" = 404
    grep -qi '^X-Content-Type-Options: nosniff' "$tmp/blocked"
done
printf 'PASS: public headers and 6 blocked/unknown paths\n'
