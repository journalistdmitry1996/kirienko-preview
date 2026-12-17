# Release review — Perplexity findings
Status: preview, not production. Do not remove noindex on GitHub Pages.
- [x] Preview asset versioning, remove fictional concert code from public bundle, safe text nodes and HTTPS ticket allowlist, navigation allowlist, active-page focus/title/inert, favicon and preview OG metadata.
- [x] Separate draft consent; disabled preview form; no personal-data collection; optional event age rating only from organizer.
- [ ] Separate static routes /about/ /events/ /media/ /program/ /holiday/ /studio/ /portfolio/, route-specific metadata, canonical absolute production URLs, sitemap and root robots.txt. Keep current transitions during redesign; verify direct entry, back/forward, no-JS navigation, focus, unique H1 and 404. No indexing on preview.
- [ ] Production release gate: verified operator identity/status/contact, applicable registration details, approved policy/consent, determine notification obligation under 152-FZ art.22, Russian data storage and mail/logs/backups, foreign preview log assessment, separate permission for public dissemination of identifiable contacts (art.10.1 where applicable). No real intake before approval. Do not assume developer is operator or exempt by title.
- [ ] Verify all artist claims, names, reviews, age ratings, image/video/music/text rights and publication permissions. No invented dates or reviews.
- [ ] Consent evidence: server timestamp and version plus archived approved text; IP logging only with documented necessity, retention and basis (not universally mandated). No sensitive or third-party data in free text. No prechecked consent.
- [ ] Production headers CSP including frame-ancestors, HSTS, nosniff, Permissions-Policy; server rate limits and abuse testing; CAPTCHA only if necessary and reviewed, no third-party scripts prior to applicable consent. Update policy, CSP, network checks when widget arrives.
- [ ] DNS/mail SPF/DKIM/DMARC, registrar MFA, verified domain ownership, repo transfer and access audit; scan full Git history for secrets, rotate if found. Public contact scraping cannot be prevented reliably.
- [ ] Real transcript/captions based on supplied media, contrast and mobile/keyboard/screen reader testing. Preview OG fetch may be limited by crawler restrictions.
- [ ] MAX direct profile link pending; retain author contact per user's explicit requirement until agreed otherwise.
- [ ] Production legal review, no draft markers, final security and browser acceptance, rollback. Confirm host and domain before changing indexation.
