import pathlib, re, sys
root=pathlib.Path(sys.argv[1])
pages=("","about","events","media","program","holiday","studio","portfolio")
attachments=("hero-artist-stage.mp4","hero-artist-stage.webp","artist-promo.mp4","artist-promo-mobile.mp4","events-promo.mp4","events-promo-mobile.mp4","logo-symbol.webp","logo-white.webp")
allowed={".html",".css",".js",".txt",".mp4",".webp",".jpg",".svg",".png"}
for p in root.rglob("*"):
    if p.is_dir():
        assert p.name in set(pages) | {"assets"}, p
        continue
    assert not p.is_symlink() and (p.suffix in allowed or p.name==".nojekyll"), p
    assert p.stat().st_size <= 100 * 1024 * 1024, p
for page in pages:
    content=(root/page/"index.html").read_text(encoding="utf8")
    assert "noindex,nofollow" in content and '<fieldset disabled>' in content and "form-action 'none'" in content and 'data-consent-version=""' in content, page
    assert content.count("<h1>")==1 and content.count("logo-white.webp")==2, page
    assert 'class="brand-logo"' in content and 'class="brand-name"' in content and 'class="brand-mark"' not in content, page
    assert content.count('class="footer-brand-logo"')==1 and 'class="footer-brand-name"' in content, page
for file in attachments:
    assert (root/"assets"/file).stat().st_size>0,file
assert (root/"robots.txt").is_file()
assert re.search(r"Disallow:\s*/", (root/"robots.txt").read_text())
assert re.search(r'href="/kirienko-preview/"', (root/"404.html").read_text(encoding="utf8"))
for path in ["privacy.html","cookies.html","legal.html","consent.html"]:
    content=(root/path).read_text(encoding="utf8")
    assert "noindex,nofollow" in content and "form-action 'none'" in content, path
for size in (16, 32, 48):
    icon = (root / "assets" / f"favicon-andrey-{size}.png").read_bytes()
    assert icon[:8] == bytes.fromhex("89504e470d0a1a0a") and icon[12:16] == b"IHDR"
    assert int.from_bytes(icon[16:20], "big") == int.from_bytes(icon[20:24], "big") == size
for path in [*(root / page / "index.html" for page in pages), *(root / p for p in ("404.html", "privacy.html", "cookies.html", "legal.html", "consent.html"))]:
    html = path.read_text(encoding="utf8")
    relative = "/kirienko-preview/assets/" if path.name == "404.html" else ("../assets/" if path.parent != root else "./assets/")
    for size in (16, 32, 48):
        assert f'sizes="{size}x{size}" href="{relative}favicon-andrey-{size}.png"' in html, path
print("PASS: 8 noindex routes, approved media only, intake disabled and legal preview separated")
