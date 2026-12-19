# kirienko-preview
Test for a website

### Optional CMS snapshot for a static preview

Export with python backend/manage.py export_public <private-staging-directory>. Then add --cms-snapshot <private-staging-directory>/published.json to tools/build_routes.py. The export includes only published events and content blocks. Never put the staging directory in the public root. Use about-lead, media-lead, program-lead, holiday-lead, studio-lead, or portfolio-lead for the short lead; empty text preserves the existing copy. The preview keeps noindex and disabled intake.
