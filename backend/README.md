# Backend v9 — development branch only
No live personal data. Do not turn on the form on GitHub Pages. Source is public; no secrets or real data belong here.
Django 5.2 LTS + PostgreSQL + OTP admin. This replaces the previously proposed Directus for the prototype to keep the request processing, CMS models and permissions in one framework. The public site remains a static snapshot.
 
## Included
- JSON intake endpoint with strict field schema, same-origin CSRF, required explicit boolean consent and matching version; off by default.
- Admin with staff permission checks and TOTP via OTPAdminSite; use individually named accounts. Provision TOTP locally using Django shell and django_otp.plugins.otp_totp.models.TOTPDevice; display config_url only in a private terminal and verify enrolment before exposing admin. Do not print secrets in CI. No public registration or password reset.
- Models for inquiries, events and text blocks. Export only published events and blocks, with explicit public-field projection. Event JS matches existing frontend; content blocks JSON is not yet connected to the UI.
- Purge command: dry run by default; apply only under approved retention procedure, including backups and destruction evidence.
 
## Installation (staging)
Use a Russian-hosted isolated staging system with synthetic records. Copy .env.example to .env, chmod 600, fill strong random secrets and domain. Keep requests off. Run docker compose build, docker compose up -d db, docker compose run --rm app python manage.py migrate, then createsuperuser, then docker compose up -d app. For local admin, use a trusted HTTPS reverse proxy and SSH/VPN access. Collect admin static files into a dedicated nonpublic build volume or host directory before enabling the proxy. App is loopback-only; database has no published port. Do not expose gunicorn directly.
 
## Release gates
Operator identity and contact, actual legal basis, separate approved consent text/version, Russian location of DB/backups/logs/mail/monitoring, notification under art. 22 if required, retention and request handling, and incident plan (art. 21: 24h/72h if applicable). Art. 18(5) localization; art. 9 separate consent; art. 19 security. Evaluate technical logs and foreign preview hosting separately. GitHub Pages must never collect actual requests. 
Before activation: production TLS, reverse-proxy overwrite X-Forwarded-Proto, no public admin route (VPN/internal proxy), request and login rate limits, strict body limits, dependency and image scans, password/TOTP enrolment and recovery, least-privilege groups (editors events/content only; director requests), audit access and deletion, encrypted backups and restore drills, model threat assessment, legal review. No external form services or Yandex secret in browser. Set AK_REQUESTS_ENABLED only after approved release gate; env flag is not proof of legal compliance.
 
Open items: frontend live form connection (same-origin), media uploads, separate role provisioning, read-access audit, exact backup/restore automation, content-block frontend rendering, Yandex partner data, operational monitoring and production penetration test. Do not deploy backend in current public preview.

## New operational tools
After migrations, run `docker compose run --rm app python manage.py setup_roles` to create exact content-editor and inquiry-manager groups. Assign only required groups to individual non-superuser staff; confirm OTP enrolment. `deploy/backup.sh` is an encrypted local dump template; install age, configure a Russian backup destination and separate recovery key, test restore and rotation before production. See THREAT-MODEL.md.

## Intake hardening
Strict UTF-8 JSON, duplicate keys and nonstandard constants rejected, 16 KiB request body limit, malformed Unicode/control-character checks, no-cache responses. These controls are defense in depth; the public reverse proxy must also enforce body and rate limits.

## Public Nginx security snippets
Use only inside a real HTTPS virtual host rooted at the isolated public build. Install nginx-rate-zones.conf at http scope and include nginx-public-headers.conf and nginx-public-locations.conf inside the HTTPS server. Do not include nginx-ci.conf in production. CI validates syntax, security headers on 200 and 404, hidden/config files and admin route blocking. TLS certificates, private admin virtual host, firewall, real IP topology, rate-limit behavior, and server configuration remain deployment gates. CSP currently permits only self-hosted assets and same-origin fetch; third-party widgets require a separate security review. The public root must never contain source or secrets, even if deny rules exist.

## Frontend intake bridge (development)
The frontend is disabled by default, even when opened locally. Only a deployment with an explicitly configured consent version in the static form and an enabled same-origin API reporting the same version can activate fields. No external API or browser storage. Only confirmed HTTP 201 plus a valid receipt enables success messaging; uncertain outcomes require contacting the director rather than automatic retry. Before configuring the version, approve and publish the exact consent text, update the draft policy/notice, verify the production origin and test the complete real HTTPS browser-to-PostgreSQL flow. CI browser fixtures mock API responses and contain synthetic data only. They are not deployed. No production activation is authorized by this change.

## Independent SEO routes (preview build)
Run `python tools/build_routes.py --out /path/to/new/public` from the repository root. This produces eight independent HTML pages, each with one H1, title, description, genuine links and note animation before navigation. Optional `--origin https://confirmed-domain.example` adds per-route canonicals/OG URLs; do not guess the real domain. Noindex and disabled intake remain mandatory for this build; no sitemap or production index activation until approved. Serve the generated output only, not the repository. The public GitHub Pages branch is unaffected. Test direct URLs, links, modal behavior and back navigation in CI. The current hash-based template remains the editable source.

## Real browser integration check
CI uses a loopback-only HTTPS test server and ephemeral synthetic consent/credentials to exercise the actual Django API and PostgreSQL from Chromium, verify exactly one saved record, and delete it. Self-signed certificate trust bypass is limited to this CI fixture, never production. The fixture and its temporary generated files must not be deployed.

## Backup restore verification
The backup script writes only age-encrypted output, requires an absolute destination outside the repository, uses private file permissions and a unique filename. A separate CI workflow creates a disposable PostgreSQL instance, encrypts a synthetic dump with an ephemeral key, restores it into a separate database and verifies a marker. No production recovery key or dump enters CI. Production backup location, scheduling, key custody, rotation, deletion and recovery objectives remain to be approved.
