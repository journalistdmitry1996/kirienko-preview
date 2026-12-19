"""Build eight separate static routes from the maintained HTML template.
Preview only: output is noindex, and real intake stays disabled.
"""
import argparse
import html
import json
import re
import shutil
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
PAGES = {
    "home": ("Андрей Кириенко — баянист и композитор", "Музыка, концертные программы и сотрудничество с баянистом Андреем Кириенко."),
    "about": ("Об артисте — Андрей Кириенко", "Биография, сценический и студийный опыт баяниста Андрея Кириенко."),
    "events": ("Афиша концертов — Андрей Кириенко", "Подтвержденные концерты и даты выступлений Андрея Кириенко."),
    "media": ("Видео и музыка — Андрей Кириенко", "Промо, концертные видео и музыкальные материалы артиста."),
    "program": ("Концертная программа — Андрей Кириенко", "Авторская концертная программа «Настоящая Россия»."),
    "holiday": ("Баянист на праздник — Андрей Кириенко", "Живая музыка, выступления на свадьбах, корпоративах и частных мероприятиях."),
    "studio": ("Заказать музыкальную композицию — Андрей Кириенко", "Авторская музыка, песни, аранжировки и студийное сотрудничество."),
    "portfolio": ("Портфолио и отзывы — Андрей Кириенко", "Сценический опыт, творческие проекты и материалы для организаторов."),
}
ASSETS = ("ambient.mp4", "promo.mp4", "artist.jpg", "audience.jpg", "stage.jpg", "folk-weave.svg", "favicon.svg", "logo-symbol.webp")
LEGAL = ("privacy.html", "consent.html", "cookies.html", "legal.html")
STATIC = ("style.css", "content-data.js", "events.js", "privacy.js", "request.js", "route.js", "route.css", "film.js", "robots.txt", ".nojekyll")

def route(key, prefix):
    return prefix + ("" if key == "home" else key + "/")

def esc(value):
    return html.escape(value, quote=True)


def read_public_snapshot(path):
    if path.stat().st_size > 1_000_000:
        raise ValueError("CMS snapshot exceeds 1 MB")
    data = json.loads(path.read_text(encoding="utf-8"))
    if not isinstance(data, dict) or set(data) != {"version", "events", "content"} or data["version"] != 1:
        raise ValueError("Expected a version 1 public CMS export")
    events, content = data["events"], data["content"]
    if not isinstance(events, list) or len(events) > 1000 or not isinstance(content, dict) or len(content) > 100:
        raise ValueError("Invalid event or content collection")
    fields = {"id", "title", "city", "venue", "date", "time", "status", "ticketUrl", "description"}
    for row in events:
        if (not isinstance(row, dict) or set(row) != fields or
                any(not isinstance(v, str) or len(v) > 4096 for v in row.values())):
            raise ValueError("Invalid public event record")
    for key, row in content.items():
        if (not re.fullmatch(r"[-a-zA-Z0-9_]{1,80}", key) or not isinstance(row, dict) or
                set(row) != {"title", "text"} or not isinstance(row["title"], str) or
                not isinstance(row["text"], str) or len(row["title"]) > 150 or len(row["text"]) > 6000):
            raise ValueError("Invalid public content block")
    return events, content

def apply_public_copy(block, route_key, content):
    if route_key not in {"about", "media", "program", "holiday", "studio", "portfolio"}:
        return block
    row = content.get(route_key + "-lead")
    if not row or not row["text"].strip():
        return block
    short = " ".join(row["text"].split())
    if len(short) > 360:
        raise ValueError("Lead is longer than 360 characters: " + route_key)
    value = esc(short)
    block, hits = re.subn(r'(<p class="large">)[\s\S]*?(</p>)', lambda m: m[1] + value + m[2], block, count=1)
    if not hits:
        raise ValueError("Missing lead slot: " + route_key)
    return block

def build(out, origin=None, snapshot=None):
    events, content = read_public_snapshot(snapshot) if snapshot else (None, {})
    if out.exists():
        raise ValueError("Output directory must not exist")
    if origin:
        p = urlsplit(origin)
        if p.scheme != "https" or not p.hostname or p.username or p.password or p.query or p.fragment or p.path not in ("", "/"):
            raise ValueError("Canonical origin must be an HTTPS origin without a path")
        origin = origin.rstrip("/")
    template = (ROOT / "index.html").read_text(encoding="utf-8")
    main = re.search(r'<main id="stage">([\s\S]*?)</main>', template)
    if not main:
        raise ValueError("Main template missing")
    sections = dict(re.findall(r'(<section\b[^>]*data-screen="([^"]+)"[^>]*>[\s\S]*?</section>)', main[1]))
    sections = {key: block for block, key in sections.items()}
    if set(sections) != set(PAGES):
        raise ValueError("Unexpected route set")
    if 'data-consent-version=""' not in template or '<fieldset disabled>' not in template or 'noindex,nofollow' not in template:
        raise ValueError("Preview safety guard failed")
    out.mkdir(parents=True)
    (out / "assets").mkdir()
    for asset in ASSETS:
        shutil.copyfile(ROOT / "assets" / asset, out / "assets" / asset)
    for name in STATIC:
        shutil.copyfile(ROOT / name, out / name)
    if events is not None:
        (out / "content-data.js").write_text("window.__SITE_EVENTS__ = " + json.dumps(events, ensure_ascii=True) + ";\n", encoding="utf-8")
    for name in LEGAL:
        doc = (ROOT / name).read_text(encoding="utf-8").replace('href="index.html', 'href="./')
        (out / name).write_text(doc, encoding="utf-8")
    error = (ROOT / "404.html").read_text(encoding="utf-8").replace('href="/kirienko-preview/"', 'href="/"')
    (out / "404.html").write_text(error, encoding="utf-8")
    keys = list(PAGES)
    for i, (key, (title, desc)) in enumerate(PAGES.items()):
        prefix = "./" if key == "home" else "../"
        block = apply_public_copy(sections[key], key, content)
        block = re.sub(r'class="page(?: active)? ', 'class="page active ', block, count=1)
        doc = template[:main.start(1)] + block + template[main.end(1):]
        doc = re.sub(r'<title>.*?</title>', '<title>'+esc(title)+'</title>', doc, count=1)
        doc = re.sub(r'<meta content="[^"]*" name="description"\s*/>', '<meta name="description" content="'+esc(desc)+'"/>', doc, count=1)
        doc = re.sub(r'<meta property="og:title" content="[^"]*"\s*/>', '<meta property="og:title" content="'+esc(title)+'"/>', doc, count=1)
        doc = re.sub(r'<meta property="og:description" content="[^"]*"\s*/>', '<meta property="og:description" content="'+esc(desc)+'"/>', doc, count=1)
        doc = re.sub(r'<meta property="og:image" content="[^"]*"\s*/>', ('<meta property="og:image" content="'+esc(origin+'/assets/artist.jpg')+'"/>') if origin else '', doc, count=1)
        if origin:
            absolute = origin + "/" + ("" if key=="home" else key+"/")
            doc = doc.replace("</head>", '<link rel="canonical" href="'+esc(absolute)+'"/><meta property="og:url" content="'+esc(absolute)+'"/></head>', 1)
        doc = re.sub(r'href="#('+"|".join(keys)+r')"', lambda x:'href="'+route(x[1],prefix)+'"', doc)
        doc = re.sub(r'(src|href|poster)="((?:assets/|style\.css|[a-z-]+\.js|(?:privacy|consent|cookies|legal)\.html)[^"]*)"', lambda x:x[1]+'="'+prefix+x[2]+'"', doc)
        doc = re.sub(r'<script src="[^"]*script\.js\?[^"]*"></script>', '<script src="'+prefix+'route.js?v=9.0.3"></script>', doc, count=1)
        doc = doc.replace('</head>', '<link rel="stylesheet" href="'+prefix+'route.css?v=9.0.2"/></head>', 1)
        doc = doc.replace('<body>', '<body class="route-page" data-route="'+key+'">', 1)
        doc = doc.replace('<button aria-label="Предыдущий раздел" class="arrow-btn prev">←</button>', '<a aria-label="Предыдущий раздел" class="arrow-btn prev" data-page="'+keys[(i-1)%len(keys)]+'" href="'+route(keys[(i-1)%len(keys)],prefix)+'">←</a>')
        doc = doc.replace('<button aria-label="Следующий раздел" class="arrow-btn next">→</button>', '<a aria-label="Следующий раздел" class="arrow-btn next" data-page="'+keys[(i+1)%len(keys)]+'" href="'+route(keys[(i+1)%len(keys)],prefix)+'">→</a>')
        doc = re.sub(r'(<span class="page-count">)[\s\S]*?</span>', lambda x:x[1]+f'{i+1:02d} <i>/</i> {len(keys):02d}</span>', doc, count=1)
        doc = re.sub(r'(<nav class="nav">[\s\S]*?</nav>)', lambda x:re.sub(r'(<a data-page="'+key+r'")',r'\1 class="current" aria-current="page"',x[1]), doc, count=1)
        directory = out if key=="home" else out/key
        directory.mkdir(exist_ok=True)
        (directory/"index.html").write_text(doc, encoding="utf-8")
    print("Built 8 separate noindex routes; intake remains disabled.")

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--out",type=Path,required=True)
    parser.add_argument("--origin",help="Optional confirmed HTTPS canonical origin; does not enable indexing")
    parser.add_argument("--cms-snapshot", type=Path, help="Optional published.json from export_public; never use an operator backup here")
    args = parser.parse_args()
    build(args.out.resolve(), args.origin, args.cms_snapshot)
