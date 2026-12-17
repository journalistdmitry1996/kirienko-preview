# Threat model and release gates
Development only. No production data or secrets may enter GitHub.
 
| Surface | Existing control | Remaining production gate |
|---|---|---|
| Request intake | strict JSON/UTF-8/schema/body length, same-origin CSRF, separate versioned consent, disabled default | same-origin UI, reverse proxy limits tested, spam controls |
| Admin | OTPAdminSite, staff groups, no public registration | VPN-only host, individual device enrollment/recovery, login limit, access audit |
| Database | ORM, isolated container network | split migration and runtime DB credentials, encrypted storage, restricted backup access |
| CMS publication | explicit public fields, draft filter, validated ticket hosts | review content for personal data/copyright, frontend integration |
| Logs | no request body in intended proxy config | inspect real host and monitoring, retention, access records |
| Dependencies | pinned direct deps, CI pip-audit | fully locked hashes, image/SBOM scan, security patch process |
| Incidents | documented 24/72h milestones when applicable | designated operator, contact, exercise, response evidence |
 
## Data handling
Do not place names/contacts in public CMS content. Never store form data in browser storage, analytics, foreign SaaS or CI. Keep consent text/version approved and archived. No advertising consent bundled into feedback.
 
## Restore drill
Provision isolated Russian test host; use synthetic data first. Keep encrypted backups and keys separate. Verify age decryption and pg_restore into an empty disposable DB; confirm row counts and admin permissions; measure restore duration. Never restore expired requests into production without reapplying deletion policy. Approve retention for backups and destruction evidence. Backup script does not schedule or rotate files.
 
## Incidents
Stop intake if needed, isolate affected systems, preserve evidence without spreading personal data, record scope and timing, appoint incident coordinator, evaluate notification under 152-FZ art. 21 (24h initial / 72h investigation when applicable), revoke compromised credentials, restore verified data, document remediation.

Synthetic CI restore drills test encryption and restore mechanics only. They are not a substitute for a host-specific disaster recovery exercise. The backup directory must also be outside the production web root.
