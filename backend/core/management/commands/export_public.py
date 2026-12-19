import json
import os
from pathlib import Path
from tempfile import NamedTemporaryFile
from django.core.management.base import BaseCommand
from core.models import Event, ContentBlock

def atomic_write(path, text):
    with NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
        try:
            f.write(text)
            f.flush()
            os.fsync(f.fileno())
            if hasattr(os, "fchmod"):
                os.fchmod(f.fileno(), 0o644)
        except BaseException:
            tmp.unlink(missing_ok=True)
            raise
    try:
        os.replace(tmp,path)
    finally:
        tmp.unlink(missing_ok=True)

class Command(BaseCommand):
    help = "Export only explicitly published events/content; never inquiries."
    def add_arguments(self,parser):
        parser.add_argument("directory")
    def handle(self,*args,**options):
        target = Path(options["directory"])
        target.mkdir(parents=True,exist_ok=True)
        events = []
        for e in Event.objects.filter(published=True).order_by("date","id"):
            e.full_clean()
            events.append(dict(id=str(e.pk), title=e.title, city=e.city, venue=e.venue, date=e.date.isoformat(), time=e.time.strftime("%H:%M") if e.time else "", status=e.status, ticketUrl=e.ticket_url, description=e.description))
        content = {b.key:{"title":b.title,"text":b.text} for b in ContentBlock.objects.filter(published=True).order_by("key")}
        atomic_write(target/"content-data.js","window.__SITE_EVENTS__ = "+json.dumps(events,ensure_ascii=True)+";\n")
        atomic_write(target/"content-blocks.json",json.dumps(content,ensure_ascii=True)+"\n")
        snapshot = {"version": 1, "events": events, "content": content}
        atomic_write(target / "published.json", json.dumps(snapshot, ensure_ascii=True) + "\n")
        self.stdout.write("Public snapshot exported")
