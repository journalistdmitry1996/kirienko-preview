import pathlib, re, sys
root=pathlib.Path(sys.argv[1])
pages=("","about","events","media","program","holiday","studio","portfolio")
attachments=("hero-artist-stage.mp4","hero-artist-stage.webp","artist-promo.mp4","artist-promo-mobile.mp4","events-promo.mp4","events-promo-mobile.mp4","logo-symbol.webp","logo-white.webp")
tracks={"budem-zhit.mp3","v-moikh-rukakh.mp3","viva.mp3","neonovy-launzh.mp3","stary-domik-u-dorogi.mp3","taiga.mp3"}
studio_excerpt="neonovy-launzh-preview.mp3"
music_dir=root/"assets"/"music"
allowed={".html",".css",".js",".txt",".mp4",".webp",".jpg",".svg",".png"}
for p in root.rglob("*"):
    if p.is_dir():
        assert p.name in set(pages) | {"assets"} or p==music_dir, p
        continue
    assert not p.is_symlink() and (p.suffix in allowed or p.name==".nojekyll" or (p.parent==music_dir and p.name in (tracks | {studio_excerpt}))), p
    assert p.stat().st_size <= 100 * 1024 * 1024, p
for page in pages:
    content=(root/page/"index.html").read_text(encoding="utf8")
    assert "noindex,nofollow" in content and '<fieldset disabled>' in content and "form-action 'none'" in content and 'data-consent-version=""' in content, page
    assert content.count("<h1>")==1 and content.count("logo-white.webp")==2, page
    assert 'class="brand-logo"' in content and 'class="brand-name"' in content and 'class="brand-mark"' not in content, page
    assert content.count('class="footer-brand-logo"')==1 and 'class="footer-brand-name"' in content, page
    assert 'Размещено для примера. Не является документом.' in content and 'terms.html' in content, page
for file in attachments:
    assert (root/"assets"/file).stat().st_size>0,file
assert (root/"robots.txt").is_file()
assert re.search(r"Disallow:\s*/", (root/"robots.txt").read_text())
assert re.search(r'href="/kirienko-preview/"', (root/"404.html").read_text(encoding="utf8"))
for path in ["privacy.html","cookies.html","legal.html","consent.html","terms.html"]:
    content=(root/path).read_text(encoding="utf8")
    assert "noindex,nofollow" in content and "form-action 'none'" in content, path
    assert "Размещено для примера. Не является документом." in content, path
for size in (16, 32, 48):
    icon = (root / "assets" / f"favicon-andrey-{size}.png").read_bytes()
    assert icon[:8] == bytes.fromhex("89504e470d0a1a0a") and icon[12:16] == b"IHDR"
    assert int.from_bytes(icon[16:20], "big") == int.from_bytes(icon[20:24], "big") == size
for path in [*(root / page / "index.html" for page in pages), *(root / p for p in ("404.html", "privacy.html", "cookies.html", "legal.html", "consent.html", "terms.html"))]:
    html = path.read_text(encoding="utf8")
    relative = "/kirienko-preview/assets/" if path.name == "404.html" else ("../assets/" if path.parent != root else "./assets/")
    for size in (16, 32, 48):
        assert f'sizes="{size}x{size}" href="{relative}favicon-andrey-{size}.png"' in html, path
assert {p.name for p in music_dir.iterdir()} == tracks | {studio_excerpt}
music=(root/"media"/"index.html").read_text(encoding="utf8")
assert 'id="music"' in music and 'Послушать больше' in music
assert re.search(r'<audio\b[^>]*preload="none"', music)
assert not re.search(r"<audio\b[^>]*(?:autoplay|src=)", music)
for track in tracks:
    assert f'../assets/music/{track}' in music and (music_dir/track).stat().st_size > 0, track
studio=(root/"studio"/"index.html").read_text(encoding="utf8")
assert f'data-source="../assets/music/{studio_excerpt}"' in studio
assert 0 < (music_dir/studio_excerpt).stat().st_size < 512 * 1024
assert re.search(r'<audio preload="none"[^>]*>', studio)
assert not re.search(r"<audio\b[^>]*(?:autoplay| src=)", studio)
assert 'class="studio-mark">REC' not in studio
for file in ("studio-preview.css","studio-preview.js"):
    assert (root/file).is_file() and f"../{file}?" in studio, file
print("PASS: 8 noindex routes, approved media only, intake disabled and legal preview separated")
