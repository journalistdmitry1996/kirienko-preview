# Credential handling and public-repository boundary

This is a PUBLIC preview repository. Anyone may download its source, history, media and static JavaScript. No encryption or obfuscation can keep a browser-delivered secret confidential. The production backend should move to an access-controlled private repository before production deployment. GitHub Pages stays a temporary public preview; never store real inquiries in GitHub.

## Secret storage
- No live API keys, Yandex partner tokens, mail credentials, database credentials, Django secret keys, SSH private keys, TOTP enrollment seeds, backup recovery keys or personal-data exports in Git, JS, HTML, CI logs or artifacts.
- Set production secrets exclusively on the approved Russian host, preferably via a dedicated secrets manager or restricted root-owned files outside the source tree. Encrypt disks/backups with separately controlled keys; use HTTPS/SSH for transport. Restrict access to service accounts. Do not commit encrypted production secret files either.
- Only genuinely public widget identifiers, verified against provider documentation, may be client-side. Partner API tokens are server-only and minimally scoped. No token in URLs, referrers, access logs or error responses.
- Use separate test/staging/production credentials. Rotate immediately on suspected exposure, revoke old values and inspect provider audit logs. Removing a secret in a later commit does not revoke it or remove copies.
- Production CI should use restricted deployment identities and short-lived credentials where supported; never pass real personal data through GitHub Actions.
- Before enabling intake: approved Russian hosting, operator and retention arrangements, encrypted backups and verified access control.

## Audit scope
CI scans reachable Git history and fetched branches/tags using Gitleaks, redacts matches, and checks for credential/database files. It cannot prove absence of every secret, scan other people's forks/caches, or inspect GitHub account settings, external providers or future servers. Do not publish scan outputs containing credentials. Review failures privately, rotate exposed credentials first, then assess history cleanup.
