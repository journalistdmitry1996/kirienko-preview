"""Acceptance for confirmed R15 scope; no unreceived media or invented text."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import re
import sys

root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path('preview-public')
def read(route):
    return (root/route/'index.html').read_text(encoding='utf8')

home,about,media,portfolio = (read(x) for x in ('','about','media','portfolio'))
class Links(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.links=[]
        self.feed(source)
    def handle_starttag(self, tag, attrs):
        if tag == 'a':
            self.links.append(dict(attrs))
about_links,media_links,portfolio_links=(Links(x).links for x in (about,media,portfolio))
result={}
def check(name, condition):
    result[name]=bool(condition)

check('home-positioning', 'Баянист-виртуоз · композитор · артист' in home)
check('about-repertoire-moved', 'class="bio-works"' not in about and 'В репертуаре артиста:' not in about)
check('media-repertoire-removed-tz5', 'class="bio-works"' not in media and 'В репертуаре артиста:' not in media and 'id="repertoire"' in media and 'id="accordina"' in media)
check('media-six-track-player-preserved', len(re.findall(r'class="track-link"',media))==6)
check('accordina-moved-exact-assets', sum('kir-accordina-' in a.get('href','') and 'data-film' in a for a in media_links)==2 and not any('kir-accordina-' in a.get('href','') for a in about_links))
check('accordina-cta-cross-route', any('bio-listen' in a.get('class','') and urlsplit(a.get('href','')).path=='../media/' and urlsplit(a.get('href','')).fragment=='accordina' for a in about_links))
check('about-biography-and-gallery-access', 'id="biography"' in about and any(urlsplit(a.get('href','')).path=='../portfolio/' and urlsplit(a.get('href','')).fragment=='photo-gallery' for a in about_links))
check('about-music-link-tz5', any(urlsplit(a.get('href','')).path=='../media/' and urlsplit(a.get('href','')).fragment=='music' for a in about_links))
check('media-no-duplicate-reviews', not any('kir-review-' in a.get('href','') for a in media_links))
check('media-reviews-access',any(urlsplit(a.get('href','')).path=='../portfolio/' and urlsplit(a.get('href','')).fragment=='video-feedback' for a in media_links))
check('portfolio-reviews-preserved-and-expanded-tz6', len({a['href'] for a in portfolio_links if 'kir-review-' in a.get('href','') and '-r21-full.mp4' in a.get('href','')})==5)
check('six-client-clips-exact', {urlsplit(a.get('href','')).path.rsplit('/',1)[-1] for a in media_links if 'promo-tile' in a.get('class','') and 'data-film' in a}=={'kir-accordina-perfect.mp4','kir-accordina-ozera.mp4','events-promo.mp4','kir-clip-duel-review-r16.mp4','kir-clip-hands-review-r16.mp4','kir-clip-house-review-r16.mp4'})
check('six-grid-prepared', '.media-six-clips' in (root/'showcase.css').read_text(encoding='utf8'))
for name,ok in result.items():
    print(('PASS' if ok else 'FAIL'),name)
print(sum(result.values()),'/',len(result))
sys.exit(not all(result.values()))
