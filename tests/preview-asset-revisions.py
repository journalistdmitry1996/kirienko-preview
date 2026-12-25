"""Check preview cache revisions after local CSS/JS changes. Use --write to refresh."""
import argparse
import hashlib
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "preview-public"
# Only version assets participating in this revision scheme; leave other URLs alone.
TRACKED = {
    "about.css", "content-data.js", "events.js", "film.js", "holiday-formats.css", "home-fit.css",
    "photos.css", "posters.css", "program.css", "legal-preview.css", "privacy.js", "request.js", "route.css", "route.js",
    "showcase.css", "studio-preview.css", "style.css", "theme.css", "theme.js", "hero-source.js", "footer.js", "patch-20261224.css",
}
ATTR = re.compile(r'(?P<name>href|src)="(?P<url>(?:\.{0,2}/|/kirienko-preview/)?[\w.-]+\.(?:css|js))(?:\?v=[^"]*)?"')
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--write", action="store_true", help="Refresh only approved local asset references")
args = parser.parse_args()
changed, seen = [], set()
revisions = {name: hashlib.sha256((ROOT / name).read_bytes()).hexdigest()[:12] for name in TRACKED}
for html in sorted(ROOT.rglob("*.html")):
    def refresh(match):
        url = match["url"]
        name = url.rsplit("/", 1)[-1]
        if name not in revisions:
            return match[0]
        target = ROOT / name if url.startswith("/kirienko-preview/") else (html.parent / url).resolve()
        assert target == ROOT / name, (html, url)
        seen.add(name)
        return f'{match["name"]}="{url}?v={revisions[name]}"'
    old = html.read_text(encoding="utf8")
    new = ATTR.sub(refresh, old)
    if new != old:
        changed.append(str(html.relative_to(ROOT)))
        if args.write:
            html.write_text(new, encoding="utf8", newline="\n")
assert seen == TRACKED, f"Unreferenced tracked assets: {TRACKED-seen}"
if changed and not args.write:
    raise SystemExit("Stale CSS/JS references (run with --write): " + ", ".join(changed))
print(f"PASS: {len(seen)} preview CSS/JS revisions checked ({len(changed)} HTML files refreshed)")
