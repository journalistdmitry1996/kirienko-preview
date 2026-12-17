"""Static verification: one page heading and working internal paths."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import sys
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.h1=0
        self.links=[]
        self.title=False
        self.noindex=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="h1": self.h1+=1
        if tag=="title": self.title=True
        if tag=="meta" and a.get("name")=="robots" and "noindex" in a.get("content",""):self.noindex=True
        for key in ("href","src","poster"):
            if key in a:self.links.append(a[key])
root=Path(sys.argv[1]).resolve()
for route in ("","about","events","media","program","holiday","studio","portfolio"):
    path=root/route/"index.html"
    p=Page()
    p.feed(path.read_text())
    assert p.h1==1 and p.title and p.noindex, route
    for link in p.links:
        u=urlsplit(link)
        if u.scheme or u.netloc or not u.path:continue
        dest=(path.parent/unquote(u.path)).resolve()
        assert dest.is_relative_to(root),link
        assert dest.exists(),(route,link)
    assert 'data-consent-version=""' in path.read_text(),route
assert not (root/"backend").exists()
assert not (root/"tests").exists()
print("PASS: 8 routes, one H1 per route, local links, noindex, disabled intake")
