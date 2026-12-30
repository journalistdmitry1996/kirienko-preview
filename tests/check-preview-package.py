import pathlib, re, sys
from event_calendar_assets import event_calendars
root=pathlib.Path(sys.argv[1])
pages=("","about","events","media","program","holiday","studio","portfolio")
attachments=("hero-artist-stage.mp4","hero-artist-stage.webp","hero-90s-desktop-web.mp4","hero-90s-mobile.mp4","hero-90s-poster.webp","artist-promo.mp4","artist-promo-mobile.mp4","events-promo.mp4","events-promo-mobile.mp4","logo-symbol.webp","logo-white.webp")
tracks={"budem-zhit.mp3","v-moikh-rukakh.mp3","viva.mp3","neonovy-launzh.mp3","stary-domik-u-dorogi.mp3","taiga.mp3"}
studio_excerpt="neonovy-launzh-preview.mp3"
music_dir=root/"assets"/"music"
allowed={".html",".css",".js",".txt",".mp4",".webp",".jpg",".svg",".png"}
for p in root.rglob("*"):
    if p.is_dir():
        assert p.name in set(pages) | {"assets"} or p==music_dir, p
        continue
    calendar_asset=p.parent==root/"assets" and re.fullmatch(r"calendar-[a-z0-9-]{1,60}\.ics",p.name)
    assert not p.is_symlink() and (calendar_asset or p.suffix in allowed or p.name==".nojekyll" or (p.parent==music_dir and p.name in (tracks | {studio_excerpt}))), p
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
assert re.search(r"Disallow:\s*/", (root/"robots.txt").read_text(encoding="utf8"))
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

# Check gallery and new video assets without fetching third-party media.
from html.parser import HTMLParser
from urllib.parse import unquote, urlsplit

class ShowcaseMarkup(HTMLParser):
    def __init__(self):
        super().__init__()
        self.gallery_links=[]
        self.images=[]
        self.clips=[]
    def handle_starttag(self, tag, attributes):
        attrs=dict(attributes)
        if tag=="a" and "data-gallery" in attrs:
            self.gallery_links.append(attrs)
        if tag=="a" and "data-film" in attrs and "kir-review-" in attrs.get("href", ""):
            self.clips.append(attrs)
        if tag=="img" and "kir-gallery-" in attrs.get("src",""):
            self.images.append(attrs)

for section, count_min in (("portfolio", 1), ("media", 0)):
    page=root/section/"index.html"
    markup=ShowcaseMarkup()
    markup.feed(page.read_text(encoding="utf8"))
    # TZ6: five complete reviews, opening featured clip removed.
    names=[pathlib.Path(urlsplit(tag["href"]).path).name for tag in markup.clips]
    expected=[]
    if section=="portfolio":
        expected.extend(["kir-review-moscow-r21-full.mp4", "kir-review-mezen-r21-full.mp4", "kir-review-vidnoe-r21-full.mp4", "kir-review-birthday-r21-full.mp4", "kir-review-corporate-r21-full.mp4"])
        assert not any(tag.get("class")=="portfolio-featured-review" for tag in markup.clips)
    assert sorted(names)==sorted(expected), (section, names)
    assert len(markup.gallery_links)>=count_min
    assert len(markup.gallery_links)==len(markup.images)
    for tag,key,suffix,max_bytes,pattern in (
        (markup.gallery_links,"href",".webp",400_000,r"kir-gallery-"),
        (markup.images,"src",".webp",42_000,r"kir-gallery-"),
        (markup.clips,"href",".mp4",15_000_000,r"kir-review-"),
    ):
        for attrs in tag:
            url=urlsplit(attrs[key])
            assert not url.netloc and not url.scheme
            asset=(page.parent/unquote(url.path)).resolve()
            assert asset.parent==(root/"assets").resolve() and asset.suffix==suffix
            assert asset.name.startswith(pattern) and 0<asset.stat().st_size<max_bytes
    for attrs in markup.images:
        assert attrs.get("loading")=="lazy" and attrs.get("alt") and attrs.get("width") and attrs.get("height")
print("PASS: photo gallery and testimonial clips use optimized local media")

assert re.search(r'class="studio-wave-seek" type="range"[^>]+aria-label="[^"]+"', studio)
assert "data-studio-wave-progress" in studio
assert "data-film-manual" not in (root/"media"/"index.html").read_text(encoding="utf8")

event_calendars(root)

# Dec 24 acceptance: shared path, private contact removed, functional no-JS afisha.
for page in pages:
    page_html=(root/page/"index.html").read_text(encoding="utf8")
    assert page_html.count('class="header-ticket"')==1, page
    prefix="./" if page=="" else "../"
    assert f'class="header-ticket" data-page="events" href="{prefix}events/?v=20261230-r22-photos"' in page_html, page
    assert 'id="cooperation" tabindex="-1"' in page_html and 'patch-20261224.css?v=' in page_html, page
footer=(root/"footer.js").read_text(encoding="utf8")
assert not re.search(r'https://t\.me/\+\d{10,}',footer)
assert 'Object.hasOwn(' not in (root/"events.js").read_text(encoding="utf8")
assert 'Object.hasOwn(' not in (root/"request.js").read_text(encoding="utf8")
event_html=(root/"events"/"index.html").read_text(encoding="utf8")
assert 'Показать прошедшие' not in event_html and 'events-archive' not in event_html
assert event_html.count('class="concert-item"')==3
assert 'О концерте' in event_html and 'Билеты в кассе площадки' in event_html
assert 'от популярных мелодий' in (root/"content-data.js").read_text(encoding="utf8")
assert 'от народных мелодий' not in (root/"content-data.js").read_text(encoding="utf8")
print("PASS: shared ticket CTA, private phone link removed, fallback contacts and current events")

# Dec 24 media pass: verify all local files as committed; preserve disabled intake.
media_patch=('kir-accordina-ozera.jpg','kir-accordina-ozera.mp4','kir-accordina-perfect.jpg','kir-accordina-perfect.mp4','kir-hero-20261225-r43-desktop.mp4','kir-hero-20261225-r4-desktop.webp','kir-hero-20261225-r43-fold.mp4','kir-hero-20261225-r4-fold.webp','kir-hero-20261225-r43-mobile.mp4','kir-hero-20261225-r4-mobile.webp','kir-program-20261223-mobile.mp4','kir-program-20261223.mp4','kir-program-20261223.webp')
for name in media_patch:
    assert 0<(root/"assets"/name).stat().st_size<100*1024*1024,name
home=(root/"index.html").read_text(encoding="utf8")
for key in ("desktop","mobile","fold"):
    revision = "r45"
    assert f'data-src="./assets/kir-hero-20261228-{revision}-{key}.mp4" data-poster="./assets/kir-hero-20261225-r4-{key}.webp"' in home
about=(root/"about"/"index.html").read_text(encoding="utf8")
assert about.count('class="bio-accordina-video"')==0
assert music.count('class="promo-tile"')==6
assert music.count('class="bio-accordina-video"')==0
for key in ('perfect','ozera'):
    assert f'id="clip-{key}"' in music and f'href="#clip-{key}"' in music
for key in ('duel','hands','house'):
    filename=f'kir-clip-{key}-review-r16.mp4'
    assert f'href="../assets/{filename}"' in music and 0<(root/'assets'/filename).stat().st_size<=24_000_000
for key in ('duel','hands','house','perfect','ozera'):
    filename=f'kir-clip-{key}-cover-r16.webp'
    assert f'src="../assets/{filename}"' in music and (root/'assets'/filename).is_file()
assert 'media-six-clips' in music and 'kir-program-photo-r16.webp' in (root/'photos.css').read_text(encoding='utf8')
for name in ('kir-program-photo-r16.webp','kir-holiday-corporate-r16.webp','kir-holiday-festival-r16.webp','kir-holiday-wedding-r16.webp','kir-composer-1-r16.webp','kir-composer-2-r16.webp','kir-composer-3-r16.webp'):
    assert 0<(root/'assets'/name).stat().st_size<600_000,name
for key in ("perfect","ozera"):
    assert f'href="../assets/kir-accordina-{key}.mp4"' in music
assert 'youtube.com/watch?v=tA_x2_949M8' not in about
program=(root/"program"/"index.html").read_text(encoding="utf8")
assert 'data-mobile-film="../assets/kir-program-20261223-mobile.mp4"' in program
assert 'href="../assets/kir-program-20261223.mp4"' in program
print("PASS: local program/accordina assets and all silent-banner source variants are present")

# Keep all preview route links on the same build, even with no JavaScript.
from urllib.parse import urlsplit,parse_qs
for page in pages:
    html=(root/page/"index.html").read_text(encoding="utf8")
    assert 'name="kir-preview-revision" content="20261230-r22-photos"' in html
    for href in re.findall(r'<a\b[^>]*?\bhref="([^"]+)"',html):
        url=urlsplit(href)
        if not url.scheme and not url.netloc and (url.path in ("./","../") or re.fullmatch(r"\.\.?/(about|events|media|program|holiday|studio|portfolio)/",url.path)):
            assert parse_qs(url.query).get("v")==["20261230-r22-photos"],(page,href)
print("PASS: all preview route navigation retains the deployment revision")

# Compact desktop breakpoint is shared; mobile retains the original toggle.
patch=(root/"patch-20261224.css").read_text(encoding="utf8")
assert "@media(min-width:1280px) and (max-width:1650px)" in patch
assert ".route-page.route-js .header .section-switcher>.menu-toggle{display:none}" in patch

# QA 25 Dec: no collapsed fractional underline and visible seasonal control in compact header.
assert "transform:scaleX(0);opacity:0" in patch
assert ".route-page .header>.winter-toggle-header:not([hidden]){display:inline-flex" in patch
assert "data-winter-available" in (root/"theme.js").read_text(encoding="utf8")

# R21 TZ6 explicitly permits one textual Factor-A credit on portfolio, but not a media link or citation elsewhere.
for page in root.rglob("*.html"):
    text=page.read_text(encoding="utf8")
    mentions=re.findall(r"Фактор[\s–—-]*[АA]",text,re.I)
    if page==root/"portfolio"/"index.html":
        assert len(mentions)==1 and '«Фактор-А» и «Главная сцена»' in text,page
    else:
        assert not mentions,page
assert home.count('id="next-live"')==1 and 'class="home-next-live-slot" hidden' in home
for name in ("privacy","cookies","legal","consent","terms"):
    h=(root/(name+".html")).read_text(encoding="utf8")
    assert 'class="legal-toolbar"' in h and 'class="legal-controls"' in h and '#site-footer' in h

# R12: B10 removed only two technical label variants; B14 then changed the same single TV shot in all three.
assert "kir-hero-20261228-r45-mobile.mp4" in home and "kir-hero-20261225-r43-mobile.mp4" not in home
assert "(orientation: portrait) and (max-width: 1100px)" in home and "(min-width: 1101px) and (max-width: 1280px) and (orientation: portrait) and (max-aspect-ratio: 4/5)" in home
import hashlib
expected_hero={'desktop': '3c6acdcfa3c4cf1ad7efea630a341f002d92241202a49db699ba853ef11a6686', 'fold': '768f4d53429ddae7b59e2d2e7b5d78375f4e10b1ea766f8f5612be106dad39f9', 'mobile': '9cf6fbd76214f9f9d456addeb14d916bfec9bcc9da78e85dc64eb7f41d903af9'}
for key,expected in expected_hero.items():
    assert hashlib.sha256((root/"assets"/f"kir-hero-20261225-r43-{key}.mp4").read_bytes()).hexdigest()==expected,key
expected_r44={'fold': 'd69f7cdc6bead97065db58a74371fb50cfe1c41714f16d8720464e4d08fde11a', 'desktop': 'ce311bccdeff5c7c9584ec6b1d259264c5cd00d6f134819a0534feca68c70358', 'mobile': 'cf6b1be34bb0363866b66ef3cd8fa17fa37711f21518bac42110a59d16499b28'}
for key,expected in expected_r44.items():
    hero=root/"assets"/f"kir-hero-20261227-r44-{key}.mp4"
    assert 0<hero.stat().st_size<25_000_000 and hashlib.sha256(hero.read_bytes()).hexdigest()==expected,key
# R17: add three corrected R45 hero files. Preserve all earlier R43/R44 SHA checks.
expected_r45={'desktop':'1ecf53313792023a56917a7123170c2bd607a453749ce6958bafcb63c5376cb5','fold':'515bd7c017e5a26a96f9e977f3e03b95f0f10698c0b86d50d49ca02cc5b7c205','mobile':'2e349630cdf22f5aa12038834d3c0c1f2c0d372de89caed490ce8838a119a247'}
for key,expected in expected_r45.items():
    hero=root/"assets"/f"kir-hero-20261228-r45-{key}.mp4"
    assert 0<hero.stat().st_size<25_000_000 and hashlib.sha256(hero.read_bytes()).hexdigest()==expected,key
for f in ("winter-hero-snowflake-r6.svg","winter-hero-snowflake-light-r6.svg"):
    assert (root/"assets"/f).is_file()


# R18 TZ5: exact client-provided external links and the optimized wedding image.
from html.parser import HTMLParser
class TZ5Markup(HTMLParser):
    def __init__(self, source):
        super().__init__(); self.tv=[]; self.images=[]; self.feed(source)
    def handle_starttag(self, tag, attrs):
        attrs=dict(attrs)
        if tag=='a' and attrs.get('class')=='bio-tv-reference': self.tv.append(attrs)
        if tag=='img': self.images.append(attrs)
links=TZ5Markup(about).tv
assert [a.get('href') for a in links]==['https://disk.yandex.ru/i/Ud7E2vPFJ7RMLQ','https://disk.yandex.ru/i/WhUnfJXlD3gp0A','https://disk.yandex.ru/i/nweKc4f3MaGaOQ']
assert all(a.get('target')=='_blank' and set(a.get('rel','').split())=={'noopener','noreferrer'} for a in links)
assert 'bio-tv-inline' not in about and 'class="bio-tv-references"' in about
holiday=(root/'holiday/index.html').read_text(encoding='utf8')
assert 'гарантируем конфиденциальность' not in holiday.lower()
wedding=[a for a in TZ5Markup(holiday).images if a.get('src')=='../assets/kir-holiday-wedding-r18.jpg']
assert len(wedding)==1 and wedding[0]['width']=='1600' and wedding[0]['height']=='900' and wedding[0].get('loading')=='lazy' and wedding[0].get('alt')
photo=root/'assets/kir-holiday-wedding-r18.jpg'
assert 0<photo.stat().st_size<300_000 and hashlib.sha256(photo.read_bytes()).hexdigest()=='f1ef2dd0b63170d26a655a40b8e9221727b71c7dfcd15cce00cf8702d1577d92'
assert (root/'assets/kir-holiday-wedding-r16.webp').is_file()
assert 'class="bio-works"' not in music and 'id="repertoire"' in music and 'id="accordina"' in music and len(re.findall(r'class="track-link"',music))==6
assert '<h1>Музыка и песни<br/><em>на заказ</em></h1>' in studio
print('PASS: TZ5 supplied TV links, exact wedding photo, repertoire deduplicated and composer title')

# R19: exact client-approved Telegram image in the private-events card.
private_section=re.search(r'<section id="private-events"[\s\S]+?</section>',holiday).group()
private_images=TZ5Markup(private_section).images
assert len(private_images)==1 and private_images[0].get('src')=='../assets/kir-holiday-private-r19.jpg'
assert private_images[0].get('width')=='1280' and private_images[0].get('height')=='720' and private_images[0].get('loading')=='lazy' and private_images[0].get('alt')
assert 'srcset' not in private_images[0] and 'kir-gallery-portrait-garmoshka' not in private_section
private_photo=root/'assets/kir-holiday-private-r19.jpg'
assert private_photo.stat().st_size==148335 and hashlib.sha256(private_photo.read_bytes()).hexdigest()=='c4395b9691080898645dcdb3a2d49dcc300a999e8b3e0bcfac7b440c41d286f0'
assert (root/'assets/kir-gallery-portrait-garmoshka.webp').is_file() and (root/'assets/kir-gallery-portrait-garmoshka-thumb.webp').is_file()
print('PASS: R19 exact private-events image, responsive source and previous portrait preserved')

# R21: client TZ6 content and safe navigation.
portfolio=(root/"portfolio"/"index.html").read_text(encoding="utf8")
media=(root/"media"/"index.html").read_text(encoding="utf8")
holiday=(root/"holiday"/"index.html").read_text(encoding="utf8")
assert "portfolio-featured-review" not in portfolio and "ФРАГМЕНТ ОТЗЫВА" not in portfolio
assert 'id="private-reviews"' in portfolio and '#private-reviews' in holiday
assert "Отзывы администрации о сольных концертах Андрея Кириенко." in portfolio
assert "Композитор, работа с артистами" in portfolio and "На сцене · визуализация" in portfolio
assert 'class="recognition-medals"' in portfolio and 'Весь список наград и благодарностей (22)' in portfolio
assert portfolio.count('class="credit-entry"')==26,(portfolio.count('class="credit-entry"'))
assert "В аккордину дуют" not in media and "Аккордина — редчайший" in media
assert "Узнайте подробнее про аккордину" in media
print("PASS: R21 portfolio, full reviews, and accordina requirements")

# R22: client-supplied project photos, one stage replacement, balanced portrait group.
portfolio=(root/'portfolio'/'index.html').read_text(encoding='utf8')
def r22_group(name):
    m=re.search(r'<section class="photo-group" id="'+name+r'">(.*?)</section>',portfolio,re.S)
    assert m, name
    return re.findall(r'<a href="\.\./assets/(kir-gallery-[^"\s]+\.webp)" data-gallery>',m.group(1))
assert portfolio.index('id="photo-projects"') < portfolio.index('id="photo-portrait"') < portfolio.index('id="photo-concert"')
assert r22_group('photo-projects')==[f'kir-gallery-{name}-r22.webp' for name in ('project-northern-ensemble','project-diploma','project-festival')]
assert r22_group('photo-portrait')==['kir-gallery-portrait-accordina-clean-r22.webp','kir-gallery-portrait-garmoshka.webp','kir-gallery-portrait-bayan-seated-r22.webp','kir-gallery-portrait-bayan-dark-r22.webp']
concert=r22_group('photo-concert')
assert len(concert)==12 and 'kir-gallery-concert-main-r22.webp' in concert and 'kir-gallery-concert-dark-stage.webp' in concert and 'kir-gallery-concert-outdoor-stage.webp' not in concert
assert '<a href="#photo-projects">Творческие проекты</a>' in portfolio
print('PASS: R22 new project photographs, approved stage replacement and 2+2 portraits')
