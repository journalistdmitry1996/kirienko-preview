"""R16 acceptance: exact confirmed TZ4 content and safe incomplete media."""
from pathlib import Path
import re,sys
from html.parser import HTMLParser
from urllib.parse import urlsplit
root=Path(sys.argv[1]) if len(sys.argv)>1 else Path('preview-public')
read=lambda p: (root/p/'index.html').read_text(encoding='utf8')
about,holiday,studio,media=map(read,['about','holiday','studio','media'])
class Links(HTMLParser):
 def __init__(self,src):super().__init__();self.links=[];self.feed(src)
 def handle_starttag(self,tag,attrs):
  if tag=='a':self.links.append(dict(attrs))
links=lambda s:Links(s).links
results={
 'artist bio CTA label and destination': 'Смотреть и слушать' in about and 'Послушать аккордину' not in about and any(a.get('class')=='button gold bio-listen' and urlsplit(a.get('href','')).path=='../media/' for a in links(about)),
 'stage links to portfolio start': any(a.get('class')=='bio-more' and urlsplit(a.get('href','')).path=='../portfolio/' and not urlsplit(a.get('href','')).fragment for a in links(about)),
 'studio links to composer': any(a.get('class')=='bio-more' and urlsplit(a.get('href','')).path=='../studio/' for a in links(about)),
 'holiday cards and jump order': re.findall(r'<section id="([^"]+)" class="holiday-format"',holiday)==['corporate','festivals','weddings','private-events'] and re.findall(r'href="#([^\"]+)">[^<]+ <span aria-hidden="true">↓',holiday)[:4]==['corporate','festivals','weddings','private-events'],
 'holiday visible pitch, claims, list': all(x in holiday for x in ['Верное решение','Один артист закрывает всю музыкальную часть мероприятия','лаунж на велком и фоновая живая музыка','виртуозное инструментальное шоу с элементами интерактива','душевные авторские песни','танцевальный блок','живое караоке, застольная песня или песня у костра','РАБОТАЕМ В РОССИИ И ЗАРУБЕЖОМ']),
 'all four confirmed descriptions': all(x in holiday for x in ['Яркие номера и попурри для торжественной части','живое караоке на «афтерпати»','Баян для большой сцены и народа','вовлечем гостей в хоровод','аккомпанемент для тостов','Не забудьте пригласить на мальчишник или девичник','А можно украсить первое свидание.']),
 'composer approved bio and recording terms': all(x in studio for x in ['талантливый композитор и профессиональный сессионный музыкант','студия Первого канала','Станислав Лисейчев','Михаил Андреев','Наталья Анфалова','Марина Райзер','в присутствии заказчика или удаленно']),
 'composer approved existing visual': 'kir-gallery-studio-concept.webp' in (root/'studio-preview.css').read_text(encoding='utf8'),
 'media approved title and no testimonials': re.search(r'<h1>Видео[-–]?(?:<br/?>)?(?:<em>)?клипы',media) is not None and not any('kir-review-' in a.get('href','') for a in links(media)),
 'TZ5 no repertoire duplicate, six existing audio tracks': 'class="bio-works"' not in media and len(re.findall(r'class="track-link"',media))==6 and 'id="accordina"' in media,
 'TZ5 confidentiality removed': 'гарантируем конфиденциальность' not in holiday.lower(),
 'TZ5 composer title': '<h1>Музыка и песни<br/><em>на заказ</em></h1>' in studio,
 'no unconfirmed external ticket/music links': not re.search(r'(?i)href="https?://[^\"]*intickets',read('events')) and 'disk.yandex.ru' not in studio,
}
for name,ok in results.items():print(('PASS' if ok else 'FAIL'),name)
print(sum(map(bool,results.values())),'/',len(results));sys.exit(not all(results.values()))
